/*
 * CFMI Offline Bible - Anonymous Usage Statistics
 *
 * Paste this source only into Google Apps Script Code.gs.
 * The web app uses POST for writes and read-only JSONP for health/verification.
 * Events are sent only after a user opts in inside the CFMI app.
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

function doGet(e) {
  var params = e && e.parameter ? e.parameter : {};

  // JSONP health route lets the app check that the web app deployment is reachable.
  if (params.action === "health") {
    var healthCallback = String(params.callback || "");
    if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(healthCallback)) {
      return json_({ ok: false, error: "Invalid callback name" });
    }
    return jsonp_(healthCallback, {
      ok: true,
      service: "CFMI Offline Bible Analytics",
      deployment: "reachable"
    });
  }

  // Mobile-compatible JSONP ingestion: a tiny GET returns an explicit
  // acknowledgement. This avoids opaque no-cors POST responses on mobile browsers.
  // Keep payloads small; the client sends one event per request.
  if (params.action === "ingest") {
    var ingestCallback = String(params.callback || "");
    if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(ingestCallback)) {
      return json_({ ok: false, error: "Invalid callback name" });
    }
    try {
      var ingestPayload = JSON.parse(String(params.payload || "{}"));
      var ingestResult = processEvents_(ingestPayload.events);
      return jsonp_(ingestCallback, ingestResult);
    } catch (ingestError) {
      return jsonp_(ingestCallback, { ok: false, error: String(ingestError) });
    }
  }

  // Read-only JSONP verification route retained for compatibility.
  if (params.action === "verify") {
    var verifyCallback = String(params.callback || "");
    if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(verifyCallback)) {
      return json_({ ok: false, error: "Invalid callback name" });
    }
    return jsonp_(verifyCallback, verifyEvents_(params));
  }

  // Do not publish aggregate usage counts from this public web-app endpoint.
  // View installations and events directly in the owner's private Google Sheet.
  return json_({
    ok: true,
    app: "CFMI Offline Bible Analytics",
    deployment: "reachable"
  });
}

function verifyEvents_(params) {
  var ss = getSpreadsheet_();
  var eventsSheet = ss.getSheetByName("Events");
  var installationsSheet = ss.getSheetByName("Installations");
  var requestedIds = String(params.ids || "").split(",").filter(function(id) { return id; });
  var foundIds = {};
  if (requestedIds.length && eventsSheet.getLastRow() > 1) {
    var rows = eventsSheet.getRange(2, 1, eventsSheet.getLastRow() - 1, 1).getValues();
    var lookup = {};
    for (var i = 0; i < requestedIds.length; i++) lookup[requestedIds[i]] = true;
    for (var j = 0; j < rows.length; j++) {
      var candidate = String(rows[j][0] || "");
      if (lookup[candidate]) foundIds[candidate] = true;
    }
  }

  var eraseId = String(params.eraseId || "");
  var erased = false;
  if (eraseId) {
    var hasInstallation = false;
    var hasEvents = false;

    if (installationsSheet.getLastRow() > 1) {
      var installationRows = installationsSheet.getRange(
        2, 1, installationsSheet.getLastRow() - 1, 1
      ).getValues();
      for (var k = 0; k < installationRows.length; k++) {
        if (String(installationRows[k][0]) === eraseId) hasInstallation = true;
      }
    }

    if (eventsSheet.getLastRow() > 1) {
      var allEventRows = eventsSheet.getRange(
        2, 1, eventsSheet.getLastRow() - 1, 2
      ).getValues();
      for (var n = 0; n < allEventRows.length; n++) {
        if (String(allEventRows[n][1]) === eraseId) hasEvents = true;
      }
    }
    erased = !hasInstallation && !hasEvents;
  }

  var foundList = Object.keys(foundIds);
  return {
    ok: true,
    foundEventIds: foundList,
    allFound: requestedIds.length === foundList.length,
    erased: eraseId ? erased : undefined
  };
}

function doPost(e) {
  var payload;
  try {
    var body = (e && e.postData && e.postData.contents) || "{}";
    payload = JSON.parse(body);
  } catch (error) {
    return json_({ ok: false, error: "Invalid JSON" });
  }
  return json_(processEvents_(payload.events));
}

function processEvents_(incoming) {
  var events = Array.isArray(incoming) ? incoming.slice(0, 50) : [];
  if (events.length === 0) {
    return { ok: true, received: 0, accepted: 0 };
  }

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return { ok: false, received: 0, accepted: 0, error: "Busy; retry later" };
  }

  try {
    var ss = getSpreadsheet_();
    var cache = CacheService.getScriptCache();
    var accepted = 0;
    var duplicates = 0;
    var rejected = 0;

    for (var i = 0; i < events.length; i++) {
      var item = events[i] || {};
      var installationId = String(item.installationId || "").substring(0, 100);
      var eventId = String(item.eventId || "").substring(0, 160);
      var type = String(item.event || "");

      if (!/^[A-Za-z0-9._:-]{16,100}$/.test(installationId) || !eventId) {
        rejected++;
        continue;
      }

      if (type === "erase_installation") {
        eraseInstallation_(ss, installationId);
        accepted++;
        continue;
      }

      if (CFMI_ALLOWED_EVENTS.indexOf(type) < 0) {
        rejected++;
        continue;
      }

      var cacheKey = "event_" + Utilities.base64EncodeWebSafe(eventId).substring(0, 180);
      if (cache.get(cacheKey)) {
        duplicates++;
        continue;
      }

      var stamp = item.timestamp ? new Date(item.timestamp) : new Date();
      if (isNaN(stamp.getTime())) {
        rejected++;
        continue;
      }

      upsertInstallation_(ss, installationId, stamp, type);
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
    return {
      ok: rejected === 0,
      received: events.length,
      accepted: accepted,
      duplicates: duplicates,
      rejected: rejected
    };
  } catch (error) {
    return { ok: false, received: 0, accepted: 0, error: String(error) };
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
  var ids = last > 1
    ? sheet.getRange(2, 1, last - 1, 1).getValues().map(function(row) { return row[0]; })
    : [];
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
    var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getValues();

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
    var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getValues();
    var dateColumn = names[n] === "Events" ? 3 : 2;

    for (var i = rows.length - 1; i >= 0; i--) {
      if (new Date(rows[i][dateColumn]).getTime() < cutoff) {
        sheet.deleteRow(i + 2);
      }
    }
  }

  props.setProperty("CFMI_LAST_CLEANUP", String(Date.now()));
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function jsonp_(callback, obj) {
  var safeCallback = String(callback).replace(/[^A-Za-z0-9_$]/g, "");
  var source = safeCallback + "(" + JSON.stringify(obj) + ");";
  return ContentService.createTextOutput(source)
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}
