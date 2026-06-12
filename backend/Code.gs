/* ============================================================
   Oak Glen Archery — Google Apps Script backend
   ------------------------------------------------------------
   This is the "form/database" the website writes to.
   It stores every signup as a row in a Google Sheet, with
   First Name and Last Name in separate columns so staff can
   sort by any column (First A–Z, Age group A–Z, Locality A–Z…).

   SETUP (full walkthrough in README.md):
     1. Create a new Google Sheet.
     2. Extensions ▸ Apps Script. Delete the sample code and
        paste THIS file in.
     3. Run `setup` once (it builds the header row). Authorize.
     4. Deploy ▸ New deployment ▸ Web app
          - Execute as:  Me
          - Who has access:  Anyone
        Copy the Web app URL into the site's config.js (ENDPOINT).
     5. Re-deploy a *new version* any time you change this code.
   ============================================================ */

var SHEET_NAME = "Signups";
var CLEAR_SECRET = "og-archery-clear-7f3a9c2e"; // for one-time wipe via clearAllSignups() or POST clearAll
var HEADERS = [
  "Timestamp", "ID", "First Name", "Last Name",
  "Activity", "Age Group", "Locality", "EditToken",
];

/** Run once from the Apps Script editor to wipe all signup rows (keeps the header). */
function clearAllSignups() {
  var sheet = getSheet_();
  var last = sheet.getLastRow();
  var deleted = Math.max(last - 1, 0);
  if (last > 1) sheet.deleteRows(2, last - 1);
  SpreadsheetApp.getActiveSpreadsheet().toast("Cleared " + deleted + " signup(s).");
}

/** Run once from the editor to create the sheet + header row. */
function setup() {
  var sheet = getSheet_();
  SpreadsheetApp.getActiveSpreadsheet().toast("Sheet ready: " + sheet.getName());
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.getRange(1, 1, 1, HEADERS.length)
         .setFontWeight("bold")
         .setBackground("#2e4a34")
         .setFontColor("#ffffff");
    sheet.setFrozenRows(1);
    sheet.hideColumns(HEADERS.indexOf("EditToken") + 1); // hide token column
  }
  return sheet;
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Find the 1-based row number for a given ID, or -1. */
function findRowById_(sheet, id) {
  var ids = sheet.getRange(2, 2, Math.max(sheet.getLastRow() - 1, 0), 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) return i + 2;
  }
  return -1;
}

/* ---------------- WRITE: create / update / delete ---------------- */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000); // serialize writes so rows don't collide
  try {
    var data = JSON.parse(e.postData.contents);
    var action = data.action;
    var sheet = getSheet_();

    if (action === "clearAll") {
      if (data.secret !== CLEAR_SECRET) {
        return json_({ status: "error", message: "Not authorized." });
      }
      var lastRow = sheet.getLastRow();
      var removed = Math.max(lastRow - 1, 0);
      if (lastRow > 1) sheet.deleteRows(2, lastRow - 1);
      return json_({ status: "ok", action: "clearAll", deleted: removed });
    }

    if (action === "create") {
      sheet.appendRow([
        new Date(), data.id, data.firstName, data.lastName,
        data.activity, data.grade, data.locality, data.token,
      ]);
      return json_({ status: "ok", action: "create", id: data.id });
    }

    if (action === "update" || action === "delete") {
      var row = findRowById_(sheet, data.id);
      if (row === -1) return json_({ status: "error", message: "Entry not found." });

      // Verify the edit token so only the original device can change it.
      var token = sheet.getRange(row, HEADERS.indexOf("EditToken") + 1).getValue();
      if (String(token) !== String(data.token)) {
        return json_({ status: "error", message: "Not authorized to modify this entry." });
      }

      if (action === "delete") {
        sheet.deleteRow(row);
        return json_({ status: "ok", action: "delete", id: data.id });
      }

      sheet.getRange(row, 1, 1, HEADERS.length).setValues([[
        new Date(), data.id, data.firstName, data.lastName,
        data.activity, data.grade, data.locality, data.token,
      ]]);
      return json_({ status: "ok", action: "update", id: data.id });
    }

    return json_({ status: "error", message: "Unknown action." });
  } catch (err) {
    return json_({ status: "error", message: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- READ: roster for the admin page ---------------- */
function doGet(e) {
  var sheet = getSheet_();
  var last = sheet.getLastRow();
  var rows = [];
  if (last > 1) {
    var values = sheet.getRange(2, 1, last - 1, HEADERS.length).getValues();
    rows = values.map(function (r) {
      return {
        timestamp: r[0],
        id:        r[1],
        firstName: r[2],
        lastName:  r[3],
        activity:  r[4],
        grade:     r[5],
        locality:  r[6],
        // EditToken (r[7]) deliberately NOT exposed
      };
    });
  }
  return json_({ status: "ok", count: rows.length, rows: rows });
}
