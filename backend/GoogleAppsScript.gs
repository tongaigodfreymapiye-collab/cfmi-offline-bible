/**
 * CFMI Offline Bible anonymous usage statistics backend.
 *
 * Creates a private Google spreadsheet on first request.
 * Deploy as a Google Apps Script Web App, Execute as: Me, Who has access: Anyone.
 *
 * Client data is opt-in. The app sends only:
 * - random browser-profile installation ID
 * - event type (new_installation, visit, active_minute, pwa_installed)
 * - event timestamp and app version
 *
 * No names, phone numbers, Bible references, user agent, IP address or location
 * are deliberately read or stored by this script.
 */
const CFMI_SHEET_NAME = "CFMI Bible App Anonymous Statistics";
const CFMI_RETENTION_DAYS = 365;
const CFMI_ALLOWED_EVENTS = ["new_installation", "visit", "active_minute", "pwa_installed"];

function setup() {
  const ss = getSpreadsheet_();
  Logger.log("CFMI analytics spreadsheet (private owner access): " + ss.getUrl());
  return ss.getUrl();
}

function doGet() {
  const ss = getSpreadsheet_();
  cleanupOldRows_(ss);
  const installations = ss.getSheetByName("Installations");
  const events = ss.getSheetByName("Events");
  const installRows = installations.getLastRow() > 1
    ? installations.getRange(2, 1, installations.getLastRow() - 1, 5).getValues()
    : [];
  const eventRows = events.getLastRow() > 1
    ? events.getRange(2, 1, events.getLastRow() - 1, 5).getValues()
    : [];
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const active = new Set();
  let visits = 0, activeMinutes = 0;
  const pwaInstallIds = new Set();
  eventRows.forEach(row => {
    const id = String(row[1] || "");
    const type = String(row[2] || "");
    const time = new Date(row[3]).getTime();
    if (type === "visit") visits++;
    if (type === "active_minute") activeMinutes++;
    if (type === "pwa_installed" && id) pwaInstallIds.add(id);
    if (time >= dayAgo && id) active.add(id);
  });
  const result = {
    app: "CFMI Offline Bible",
    installations: installRows.length,
    visits: visits,
    activeUsersLast24Hours: active.size,
    activeMinutes: activeMinutes,
    pwaInstalls: pwaInstallIds.size,
    retentionDays: CFMI_RETENTION_DAYS
  };
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  let payload;
  try {
    payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (error) {
    return json_({ ok: false, error: "Invalid JSON" });
  }
  const events = Array.isArray(payload.events) ? payload.events.slice(0, 50) : [];
  if (!events.length) return json_({ ok: true, accepted: 0 });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return json_({ ok: false, error: "Busy; retry later" });

  try {
    const ss = getSpreadsheet_();
    const cache = CacheService.getScriptCache();
    let accepted = 0;
    events.forEach(item => {
      const installationId = String(item.installationId || "").slice(0, 100);
      const eventId = String(item.eventId || "").slice(0, 160);
      const type = String(item.event || "");
      if (!/^[A-Za-z0-9._:-]{16,100}$/.test(installationId) || !eventId) return;

      // Consent withdrawal asks the backend to erase this pseudonymous ID and its events.
      if (type === "erase_installation") {
        eraseInstallation_(ss, installationId);
        accepted++;
        return;
      }
      if (CFMI_ALLOWED_EVENTS.indexOf(type) < 0) return;
      const cacheKey = "event_" + Utilities.base64EncodeWebSafe(eventId).slice(0, 180);
      if (cache.get(cacheKey)) return;
      const stamp = item.timestamp ? new Date(item.timestamp) : new Date();
      if (isNaN(stamp.getTime())) return;

      upsertInstallation_(ss, installationId, stamp, type, String(item.appVersion || "").slice(0, 20));
      ss.getSheetByName("Events").appendRow([
        eventId, installationId, type, stamp, String(item.appVersion || "").slice(0, 20)
      ]);
      cache.put(cacheKey, "1", 21600);
      accepted++;
    });
    cleanupOldRows_(ss);
    return json_({ ok: true, accepted: accepted });
  } catch (error) {
    return json_({ ok: false, error: String(error) });
  } finally {
    lock.releaseLock();
  }
}

function getSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty("CFMI_ANALYTICS_SHEET_ID");
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create(CFMI_SHEET_NAME);
    props.setProperty("CFMI_ANALYTICS_SHEET_ID", ss.getId());
  }
  ensureSheet_(ss, "Installations", [
    "Installation ID", "First Seen UTC", "Last Seen UTC", "PWA Installed", "Last Event"
  ]);
  ensureSheet_(ss, "Events", [
    "Event ID", "Installation ID", "Event", "Timestamp UTC", "App Version"
  ]);
  return ss;
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function upsertInstallation_(ss, id, stamp, type, version) {
  const sheet = ss.getSheetByName("Installations");
  const last = sheet.getLastRow();
  const ids = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getValues().flat() : [];
  const found = ids.indexOf(id);
  if (found < 0) {
    sheet.appendRow([id, stamp, stamp, type === "pwa_installed" ? "Yes" : "No", type]);
  } else {
    const row = found + 2;
    sheet.getRange(row, 3).setValue(stamp);
    sheet.getRange(row, 5).setValue(type);
    if (type === "pwa_installed") sheet.getRange(row, 4).setValue("Yes");
  }
}

function eraseInstallation_(ss, id) {
  ["Events", "Installations"].forEach(name => {
    const sheet = ss.getSheetByName(name);
    if (!sheet || sheet.getLastRow() < 2) return;
    const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, name === "Events" ? 5 : 5).getValues();
    for (let i = values.length - 1; i >= 0; i--) {
      const match = name === "Events" ? String(values[i][1]) === id : String(values[i][0]) === id;
      if (match) sheet.deleteRow(i + 2);
    }
  });
}

function cleanupOldRows_(ss) {
  const props = PropertiesService.getScriptProperties();
  const lastCleanup = Number(props.getProperty("CFMI_LAST_CLEANUP") || 0);
  if (Date.now() - lastCleanup < 24 * 60 * 60 * 1000) return;
  const cutoff = Date.now() - CFMI_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  const events = ss.getSheetByName("Events");
  if (events && events.getLastRow() > 1) {
    const rows = events.getRange(2, 1, events.getLastRow() - 1, 5).getValues();
    for (let i = rows.length - 1; i >= 0; i--) {
      if (new Date(rows[i][3]).getTime() < cutoff) events.deleteRow(i + 2);
    }
  }
  const installs = ss.getSheetByName("Installations");
  if (installs && installs.getLastRow() > 1) {
    const rows = installs.getRange(2, 1, installs.getLastRow() - 1, 5).getValues();
    for (let i = rows.length - 1; i >= 0; i--) {
      if (new Date(rows[i][2]).getTime() < cutoff) installs.deleteRow(i + 2);
    }
  }
  props.setProperty("CFMI_LAST_CLEANUP", String(Date.now()));
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
