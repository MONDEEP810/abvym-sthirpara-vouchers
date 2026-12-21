/**
 * Google Apps Script for ABVYM Sthirpara Branch Digital Voucher System
 *
 * Setup:
 * 1. Open your Google Spreadsheet -> Extensions -> Apps Script.
 * 2. Paste this entire file and save.
 * 3. Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Copy the Web App URL into the app's "Google Sheet Setup" dialog.
 */

const SHEET_NAME = 'Vouchers';
const HEADERS = [
  'ID',
  'Voucher No.',
  'Date',
  'Debit A/c',
  'To',
  'Amount (Rs)',
  'Pay Rupees (in words)',
  'Payment Mode',
  'Cheque No.',
  'Cheque Dated',
  'Cheque Bank',
  'On Account Of',
  'Received Words',
  'Status',
  'Updated At'
];

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'getVouchers';
    if (action !== 'getVouchers') {
      return jsonResponse_({ ok: false, error: 'Unsupported action' });
    }
    const sheet = getOrCreateSheet_();
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) {
      return jsonResponse_({ ok: true, vouchers: [] });
    }

    const vouchers = data.slice(1).map((row) => ({
      id: String(row[0] || ''),
      voucherNo: String(row[1] || ''),
      voucherDate: String(row[2] || ''),
      debitAccount: String(row[3] || ''),
      payeeTo: String(row[4] || ''),
      amountNum: String(row[5] || ''),
      amountWords: String(row[6] || ''),
      paymentMode: String(row[7] || 'Cash'),
      chequeNo: String(row[8] || ''),
      chequeDated: String(row[9] || ''),
      chequeBank: String(row[10] || ''),
      onAccountOf: String(row[11] || ''),
      receivedWords: String(row[12] || ''),
      status: String(row[13] || 'Not Checked'),
      updatedAt: String(row[14] || '')
    })).filter((v) => v.id);

    return jsonResponse_({ ok: true, vouchers: vouchers });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    if (payload.action !== 'upsertVouchers' || !Array.isArray(payload.vouchers)) {
      return jsonResponse_({ ok: false, error: 'Invalid payload' });
    }

    const sheet = getOrCreateSheet_();
    const existingData = sheet.getDataRange().getValues();
    const rowById = {};
    for (let i = 1; i < existingData.length; i++) {
      const id = String(existingData[i][0] || '');
      if (id) rowById[id] = i + 1; // 1-indexed row number
    }

    payload.vouchers.forEach((v) => {
      const rowValues = [
        v.id || '',
        v.voucherNo || '',
        v.voucherDate || '',
        v.debitAccount || '',
        v.payeeTo || '',
        v.amountNum || '',
        v.amountWords || '',
        v.paymentMode || 'Cash',
        v.chequeNo || '',
        v.chequeDated || '',
        v.chequeBank || '',
        v.onAccountOf || '',
        v.receivedWords || v.amountWords || '',
        v.status || 'Not Checked',
        v.updatedAt || v.createdAt || new Date().toISOString()
      ];

      if (v.id && rowById[v.id]) {
        sheet.getRange(rowById[v.id], 1, 1, HEADERS.length).setValues([rowValues]);
      } else {
        sheet.appendRow(rowValues);
      }
    });

    return jsonResponse_({ ok: true, count: payload.vouchers.length });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  }
}
