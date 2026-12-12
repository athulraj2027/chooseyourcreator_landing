// Paste into the Google Sheet: Extensions > Apps Script.
// Set SECRET to the same value as GOOGLE_SHEET_SECRET, then deploy as a Web app.
const SECRET = "change-me";
const SHEET_NAME = "Waitlist";

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.secret !== SECRET) return reply({ ok: false, error: "unauthorized" });

    lock.waitLock(10000);
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) sheet.appendRow(["Joined at", "Email", "Role", "Source"]);

    const email = String(data.email).toLowerCase();
    const rows = sheet.getLastRow() - 1;
    const existing = rows > 0 ? sheet.getRange(2, 2, rows, 1).getValues().flat() : [];
    if (existing.indexOf(safe(email)) !== -1 || existing.indexOf(email) !== -1) {
      return reply({ ok: true, duplicate: true });
    }

    sheet.appendRow([new Date(), safe(email), safe(data.role), safe(data.source)]);
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Stops a value such as "=HYPERLINK(...)" being run as a formula.
function safe(value) {
  const text = String(value || "");
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
