/*
 * CFMI Offline Bible - Anonymous Usage Statistics
 *
 * IMPORTANT:
 * Paste only this file into Google Apps Script Code.gs.
 * Do not paste the Markdown setup guide into Code.gs.
 *
 * The app sends events only after a user opts in.
 * The spreadsheet is private to the script owner unless separately shared.
 */

var CFMI_SHEET_NAME = "CFMI Bible App Anonymous Statistics";
var CFMI_RETENTION_DAYS = 365;
var CFMI_ALLOWED_EVENTS = [
  "new_installation",
  "visit",
  "active_minute",
  "pwa_installed"
];

function setup() {
  var ss = getSpreadsheet_();
  Logger.log("CFMI analytics spreadsheet (private owner access): " + ss.getUrl());
  return ss.getUrl();
}

function doGet() {
  var ss = getSpreadsheet_();
  cleanupOldRows_(ss);

  var installations = ss.getSheetByName("Installations");
  var events = ss.getSheetByName("Events");

  var installRows = [];
  if (installations.getLastRow() > 1) {
    installRows = installations.getRange(
      2, 1, installations.getLastRow() - 1, 5
    ).getValues();
  }

  var eventRows = [];
  if (events.getLastRow() > 1) {
    eventRows = events.getRange(
      2, 1, events.getLastRow() - 1, 5
    ).getValues();
  }

  var dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  var activeUsers = {};
  var pwaInstallIds = {};
  var visits = 0;
  var activeMinutes = 0;

  for (var i = 0; i < eventRows.length; i++) {
    var id = String(eventRows[i][1] || "");
    var type = String(eventRows[i][2] || "");
    var timestamp = new Date(eventRows[i][3]).getTime();

    if (type === "visit") visits++;
    if (type === "active_minute") activeMinutes++;
    if (type === "pwa_installed" && id) pwaInstallIds[id] = true;
    if (timestamp >= dayAgo && id) activeUsers[id] = true;
  }

  var result = {
    app: "CFMI Offline Bible",
    installations: installRows.length,
    visits: visits,
    activeUsersLast24Hours: Object.keys(activeUsers).length,
    activeMinutes: activeMinutes,
    pwaInstalls: Object.keys(pwaInstallIds).length,
    retentionDays: CFMI_RETENTION_DAYS
  };

  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var payload;

  try {
    var body = (e && e.postData && e.postData.contents) || "{}";
    payload = JSON.parse(body);
  } catch (error) {
    return json_({ ok: false, error: "Invalid JSON" });
  }

  var incoming = Array.isArray(payload.events) ? payload.events.slice(0, 50) : [];
  if (incoming.length === 0) {
    return json_({ ok: true, accepted: 0 });
  }

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return json_({ ok: false, error: "Busy; retry later" });
  }

  try {
    var ss = getSpreadsheet_();
    var cache = CacheService.getScriptCache();
    var accepted = 0;

    for (var i = 0; i < incoming.length; i++) {
      var item = incoming[i] || {};
      var installationId = String(item.installationId || "").substring(0, 100);
      var eventId = String(item.eventId || "").substring(0, 160);
      var type = String(item.event || "");

      if (!/^[A-Za-z0-9._:-]{16,100}$/.test(installationId) || !eventId) {
        continue;
      }

      if (type === "erase_installation") {
        eraseInstallation_(ss, installationId);
        accepted++;
        continue;
      }

      if (CFMI_ALLOWED_EVENTS.indexOf(type) < 0) continue;

      var cacheKey = "event_" + Utilities.base64EncodeWebSafe(eventId).substring(0, 180);
      if (cache.get(cacheKey)) continue;

      var stamp = item.timestamp ? new Date(item.timestamp) : new Date();
      if (isNaN(stamp.getTime())) continue;

      upsertInstallation_(
        ss,
        installationId,
        stamp,
        type
      );

      ss.getSheetByName("Events").appendRow([
        eventId,
        installationId,
        type,
        stamp,
        String(item.appVersion || "").substring(0, 20)
      ]);

      cache.put(cacheKey, "1", 21600);
      accepted++;
    }

    cleanupOldRows_(ss);
    return json_({ ok: true, accepted: accepted });
  } catch (error) {
    return json_({ ok: false, error: String(error) });
  } finally {
    lock.releaseLock();
  }
}

function getSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("CFMI_ANALYTICS_SHEET_ID");
  var ss;

  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create(CFMI_SHEET_NAME);
    props.setProperty("CFMI_ANALYTICS_SHEET_ID", ss.getId());
  }

  ensureSheet_(ss, "Installations", [
    "Installation ID",
    "First Seen UTC",
    "Last Seen UTC",
    "PWA Installed",
    "Last Event"
  ]);

  ensureSheet_(ss, "Events", [
    "Event ID",
    "Installation ID",
    "Event",
    "Timestamp UTC",
    "App Version"
  ]);

  return ss;
}

function ensureSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function upsertInstallation_(ss, id, stamp, type) {
  var sheet = ss.getSheetByName("Installations");
  var last = sheet.getLastRow();
  var ids = [];

  if (last > 1) {
    ids = sheet.getRange(2, 1, last - 1, 1).getValues();
    ids = ids.map(function(row) { return row[0]; });
  }

  var found = ids.indexOf(id);

  if (found < 0) {
    sheet.appendRow([
      id,
      stamp,
      stamp,
      type === "pwa_installed" ? "Yes" : "No",
      type
    ]);
  } else {
    var rowNumber = found + 2;
    sheet.getRange(rowNumber, 3).setValue(stamp);
    sheet.getRange(rowNumber, 5).setValue(type);

    if (type === "pwa_installed") {
      sheet.getRange(rowNumber, 4).setValue("Yes");
    }
  }
}

function eraseInstallation_(ss, id) {
  var names = ["Events", "Installations"];

  for (var n = 0; n < names.length; n++) {
    var name = names[n];
    var sheet = ss.getSheetByName(name);

    if (!sheet || sheet.getLastRow() < 2) continue;

    var rows = sheet.getRange(
      2, 1, sheet.getLastRow() - 1, 5
    ).getValues();

    for (var i = rows.length - 1; i >= 0; i--) {
      var match = name === "Events"
        ? String(rows[i][1]) === id
        : String(rows[i][0]) === id;

      if (match) sheet.deleteRow(i + 2);
    }
  }
}

function cleanupOldRows_(ss) {
  var props = PropertiesService.getScriptProperties();
  var lastCleanup = Number(props.getProperty("CFMI_LAST_CLEANUP") || 0);

  if (Date.now() - lastCleanup < 24 * 60 * 60 * 1000) return;

  var cutoff = Date.now() - CFMI_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  var names = ["Events", "Installations"];

  for (var n = 0; n < names.length; n++) {
    var sheet = ss.getSheetByName(names[n]);
    if (!sheet || sheet.getLastRow() < 2) continue;

    var rows = sheet.getRange(
      2, 1, sheet.getLastRow() - 1, 5
    ).getValues();

    // Events use column 4 (timestamp); installations use column 3 (last seen).
    var dateColumn = names[n] === "Events" ? 3 : 2;

    for (var i = rows.length - 1; i >= 0; i--) {
      var rowTime = new Date(rows[i][dateColumn]).getTime();
      if (rowTime < cutoff) sheet.deleteRow(i + 2);
    }
  }

  props.setProperty("CFMI_LAST_CLEANUP", String(Date.now()));
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
