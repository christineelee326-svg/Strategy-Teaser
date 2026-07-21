/**
 * Strategy Diagnostic — Response Logger
 * -------------------------------------
 * Receives a POST from the diagnostic web app (JS/app.js -> submitDataToBackend)
 * and appends one row per submission to the "Responses" sheet:
 * contact info, the six dimension scores, the archetype, the two focus areas,
 * and all twelve individual answers.
 *
 * The web app posts JSON with this shape:
 * {
 *   userInfo:    { fullName, workEmail, jobRole, companyName },
 *   scores:      { dimensions: { SS, TR, IN, PO, OU, AG } },
 *   userAnswers: [ { questionIndex, likertResponse }, ... ],   // 12 items
 *   overall:     { archetype, focusAreas: [dimKey, dimKey] }
 * }
 */

// The Google Sheet this script writes to (Strategy Diagnostic — Responses).
var SHEET_ID   = '1CHuQ9v4rddhwWpv2XlmqLSbPTGijgrcdH1D5q0sZNLY';
var SHEET_NAME = 'Responses';

var DIM_KEYS = ['SS', 'TR', 'IN', 'PO', 'OU', 'AG'];

// Labels for the 12 answers, in the exact order questions appear in the app
// (two per dimension: SS, SS, TR, TR, IN, IN, PO, PO, OU, OU, AG, AG).
var QUESTION_LABELS = [
  'Q1 (SS)', 'Q2 (SS)',
  'Q3 (TR)', 'Q4 (TR)',
  'Q5 (IN)', 'Q6 (IN)',
  'Q7 (PO)', 'Q8 (PO)',
  'Q9 (OU)', 'Q10 (OU)',
  'Q11 (AG)', 'Q12 (AG)'
];
var NUM_QUESTIONS = QUESTION_LABELS.length;

/**
 * Handles submissions from the diagnostic web app.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000); // avoid two submissions writing at once
  try {
    var data = JSON.parse(e.postData.contents);
    var sheet = getSheet_();

    // Write the header row the first time the sheet is used.
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(buildHeader_());
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, sheet.getLastColumn()).setFontWeight('bold');
    }

    sheet.appendRow(buildRow_(data));
    return jsonResponse_({ status: 'success' });
  } catch (err) {
    return jsonResponse_({ status: 'error', message: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Lets you confirm the deployment is live by opening the web app URL in a browser.
 */
function doGet() {
  return ContentService.createTextOutput('Strategy Diagnostic logger is running.');
}

function getSheet_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

function buildHeader_() {
  var header = ['Timestamp', 'Name', 'Email', 'Role', 'Company', 'Archetype', 'Focus Areas'];
  DIM_KEYS.forEach(function (d) { header.push('Score ' + d); });
  return header.concat(QUESTION_LABELS);
}

function buildRow_(data) {
  var info    = data.userInfo || {};
  var dims    = (data.scores && data.scores.dimensions) || {};
  var overall = data.overall || {};

  // Place each answer in its fixed column by questionIndex (0–11).
  var answers = [];
  for (var i = 0; i < NUM_QUESTIONS; i++) answers.push('');
  (data.userAnswers || []).forEach(function (a) {
    if (a && typeof a.questionIndex === 'number' &&
        a.questionIndex >= 0 && a.questionIndex < NUM_QUESTIONS) {
      answers[a.questionIndex] = a.likertResponse;
    }
  });

  var row = [
    new Date(),
    info.fullName    || '',
    info.workEmail   || '',
    info.jobRole     || '',
    info.companyName || '',
    overall.archetype || '',
    (overall.focusAreas || []).join(', ')
  ];
  DIM_KEYS.forEach(function (d) {
    row.push(dims[d] != null ? dims[d] : '');
  });
  return row.concat(answers);
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
