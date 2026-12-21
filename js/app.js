import { indianRupeesToWords } from './numberToWords.js';
import {
  loadVouchers,
  saveVouchers,
  loadPresets,
  savePresets,
  loadSettings,
  saveSettings,
  getNextVoucherNumber
} from './storage.js';
import { uploadVouchersToSheet, fetchVouchersFromSheet } from './sheets.js';
import {
  renderVoucherCardHtml,
  buildFourUpA4Pages,
  formatDateDDMMYYYY
} from './voucherRenderer.js';

// Application State
let vouchers = loadVouchers();
let presets = loadPresets();
let settings = loadSettings();
let selectedIds = new Set();

// DOM References
const form = document.getElementById('voucherForm');
const editingIdInput = document.getElementById('editingId');
const editingBadge = document.getElementById('editingBadge');
const editingVoucherNo = document.getElementById('editingVoucherNo');
const btnSaveVoucher = document.getElementById('btnSaveVoucher');
const btnResetForm = document.getElementById('btnResetForm');

const voucherNoInput = document.getElementById('voucherNo');
const voucherDateInput = document.getElementById('voucherDate');
const debitAccountInput = document.getElementById('debitAccount');
const payeeToInput = document.getElementById('payeeTo');
const amountNumInput = document.getElementById('amountNum');
const amountWordsInput = document.getElementById('amountWords');
const receivedWordsInput = document.getElementById('receivedWords');
const onAccountOfInput = document.getElementById('onAccountOf');
const chequeFieldsDiv = document.getElementById('chequeFields');
const chequeNoInput = document.getElementById('chequeNo');
const chequeDatedInput = document.getElementById('chequeDated');
const chequeBankInput = document.getElementById('chequeBank');

const liveVoucherPreview = document.getElementById('liveVoucherPreview');
const presetChips = document.getElementById('presetChips');
const providerNamesList = document.getElementById('providerNamesList');

const voucherTableBody = document.getElementById('voucherTableBody');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const selectAllCheckbox = document.getElementById('selectAllCheckbox');
const selectedPrintCount = document.getElementById('selectedPrintCount');
const pendingUploadCount = document.getElementById('pendingUploadCount');

const sheetStatusPill = document.getElementById('sheetStatusPill');
const sheetStatusText = document.getElementById('sheetStatusText');
const btnUploadSheet = document.getElementById('btnUploadSheet');
const btnSelectFour = document.getElementById('btnSelectFour');
const btnPrintSelected = document.getElementById('btnPrintSelected');
const btnPrintSinglePreview = document.getElementById('btnPrintSinglePreview');

const printSheetArea = document.getElementById('printSheetArea');
const printPreviewModal = document.getElementById('printPreviewModal');
const printPreviewContainer = document.getElementById('printPreviewContainer');
const btnTriggerPrint = document.getElementById('btnTriggerPrint');

const presetsModal = document.getElementById('presetsModal');
const presetAddForm = document.getElementById('presetAddForm');
const presetManageList = document.getElementById('presetManageList');

const sheetsModal = document.getElementById('sheetsModal');
const appsScriptUrlInput = document.getElementById('appsScriptUrlInput');
const btnSaveSheetsUrl = document.getElementById('btnSaveSheetsUrl');
const btnPullFromSheet = document.getElementById('btnPullFromSheet');

const toastEl = document.getElementById('toast');
let toastTimer = null;

function showToast(message, durationMs = 3200) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, durationMs);
}

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPaymentMode() {
  const checked = form.querySelector('input[name="paymentMode"]:checked');
  return checked ? checked.value : 'Cash';
}

function setPaymentMode(mode) {
  const target = form.querySelector(`input[name="paymentMode"][value="${mode}"]`);
  if (target) target.checked = true;
  chequeFieldsDiv.classList.toggle('hidden', mode !== 'Cheque');
}

function getFormSnapshot() {
  return {
    voucherNo: voucherNoInput.value.trim(),
    voucherDate: voucherDateInput.value,
    debitAccount: debitAccountInput.value.trim(),
    payeeTo: payeeToInput.value.trim(),
    amountNum: amountNumInput.value.trim(),
    amountWords: amountWordsInput.value.trim(),
    paymentMode: getPaymentMode(),
    chequeNo: chequeNoInput.value.trim(),
    chequeDated: chequeDatedInput.value,
    chequeBank: chequeBankInput.value.trim(),
    onAccountOf: onAccountOfInput.value.trim(),
    receivedWords: receivedWordsInput.value.trim()
  };
}

function updateLivePreview() {
  liveVoucherPreview.innerHTML = renderVoucherCardHtml(getFormSnapshot());
}

function resetFormToNew() {
  editingIdInput.value = '';
  editingBadge.classList.add('hidden');
  btnSaveVoucher.textContent = 'Save Voucher (Not Checked)';
  form.reset();
  voucherNoInput.value = getNextVoucherNumber(vouchers);
  voucherDateInput.value = getTodayISO();
  setPaymentMode('Cash');
  updateLivePreview();
}

function loadVoucherIntoForm(v) {
  editingIdInput.value = v.id;
  editingVoucherNo.textContent = v.voucherNo;
  editingBadge.classList.remove('hidden');
  btnSaveVoucher.textContent = 'Update Voucher';

  voucherNoInput.value = v.voucherNo || '';
  voucherDateInput.value = v.voucherDate || getTodayISO();
  debitAccountInput.value = v.debitAccount || '';
  payeeToInput.value = v.payeeTo || '';
  amountNumInput.value = v.amountNum || '';
  amountWordsInput.value = v.amountWords || '';
  setPaymentMode(v.paymentMode || 'Cash');
  chequeNoInput.value = v.chequeNo || '';
  chequeDatedInput.value = v.chequeDated || '';
  chequeBankInput.value = v.chequeBank || '';
  onAccountOfInput.value = v.onAccountOf || '';
  receivedWordsInput.value = v.receivedWords || v.amountWords || '';

  updateLivePreview();
  voucherNoInput.focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderPresets() {
  presetChips.innerHTML = '';
  providerNamesList.innerHTML = '';
  presetManageList.innerHTML = '';

  presets.forEach((p) => {
    // Quick select chip
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'preset-chip';
    chip.innerHTML = `<span>${escapeText(p.name)}</span> <span class="preset-chip-amt">&#8377;${p.amount}</span>`;
    chip.addEventListener('click', () => {
      payeeToInput.value = p.name;
      amountNumInput.value = p.amount;
      const words = indianRupeesToWords(p.amount);
      amountWordsInput.value = words;
      receivedWordsInput.value = words;
      if (p.debit && !debitAccountInput.value.trim()) {
        debitAccountInput.value = p.debit;
      }
      updateLivePreview();
      onAccountOfInput.focus();
    });
    presetChips.appendChild(chip);

    // Datalist option
    const opt = document.createElement('option');
    opt.value = p.name;
    providerNamesList.appendChild(opt);

    // Manage modal item
    const li = document.createElement('li');
    li.className = 'preset-manage-item';
    li.innerHTML = `
      <div>
        <strong>${escapeText(p.name)}</strong> &mdash; &#8377;${p.amount}
        ${p.debit ? `<span style="color:#57534e">(${escapeText(p.debit)})</span>` : ''}
      </div>
      <button type="button" class="btn btn-danger-ghost" data-del-preset="${p.id}">Remove</button>
    `;
    li.querySelector('[data-del-preset]').addEventListener('click', () => {
      presets = presets.filter((item) => item.id !== p.id);
      savePresets(presets);
      renderPresets();
    });
    presetManageList.appendChild(li);
  });
}

function escapeText(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function getFilteredVouchers() {
  const q = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;
  return vouchers.filter((v) => {
    if (status !== 'all' && v.status !== status) return false;
    if (!q) return true;
    const hay = `${v.voucherNo} ${v.payeeTo} ${v.debitAccount} ${v.onAccountOf} ${formatDateDDMMYYYY(v.voucherDate)}`.toLowerCase();
    return hay.includes(q);
  });
}

function updateCountsAndStatus() {
  const pendingCount = vouchers.filter((v) => !v.uploaded).length;
  pendingUploadCount.textContent = String(pendingCount);
  selectedPrintCount.textContent = String(selectedIds.size);

  if (settings.appsScriptUrl) {
    sheetStatusPill.classList.add('connected');
    sheetStatusText.textContent = 'Google Sheet Connected';
  } else {
    sheetStatusPill.classList.remove('connected');
    sheetStatusText.textContent = 'Local Mode';
  }
}

function renderTable() {
  const filtered = getFilteredVouchers();
  voucherTableBody.innerHTML = '';

  if (!filtered.length) {
    emptyState.classList.remove('hidden');
  } else {
    emptyState.classList.add('hidden');
  }

  filtered.forEach((v) => {
    const tr = document.createElement('tr');
    const isChecked = v.status === 'Checked';
    const isSelected = selectedIds.has(v.id);

    tr.innerHTML = `
      <td class="col-check">
        <input type="checkbox" class="row-select" data-id="${v.id}" ${isSelected ? 'checked' : ''} />
      </td>
      <td><strong>${escapeText(v.voucherNo)}</strong></td>
      <td>${escapeText(formatDateDDMMYYYY(v.voucherDate))}</td>
      <td>${escapeText(v.debitAccount)}</td>
      <td>${escapeText(v.payeeTo)}</td>
      <td>${escapeText(v.onAccountOf)}</td>
      <td class="col-amount">&#8377;${escapeText(v.amountNum)}/-</td>
      <td>
        <button type="button" class="status-pill ${isChecked ? 'checked' : 'not-checked'}" data-toggle-status="${v.id}" title="Click to toggle Checked / Not Checked">
          ${escapeText(v.status)}
        </button>
      </td>
      <td>
        <span class="sync-pill ${v.uploaded ? 'uploaded' : 'pending'}">
          ${v.uploaded ? 'Uploaded' : 'Pending'}
        </span>
      </td>
      <td class="col-actions">
        <button type="button" class="btn btn-edit-ghost" data-edit="${v.id}">Edit</button>
        <button type="button" class="btn btn-danger-ghost" data-delete="${v.id}">Delete</button>
      </td>
    `;

    tr.querySelector('.row-select').addEventListener('change', (e) => {
      if (e.target.checked) selectedIds.add(v.id);
      else selectedIds.delete(v.id);
      updateCountsAndStatus();
    });

    tr.querySelector('[data-toggle-status]').addEventListener('click', () => {
      v.status = v.status === 'Checked' ? 'Not Checked' : 'Checked';
      v.uploaded = false; // Mark dirty so updated status can be uploaded
      saveVouchers(vouchers);
      renderTable();
      updateCountsAndStatus();
    });

    tr.querySelector('[data-edit]').addEventListener('click', () => {
      loadVoucherIntoForm(v);
    });

    tr.querySelector('[data-delete]').addEventListener('click', () => {
      if (!confirm(`Delete Voucher #${v.voucherNo}?`)) return;
      vouchers = vouchers.filter((item) => item.id !== v.id);
      selectedIds.delete(v.id);
      saveVouchers(vouchers);
      renderTable();
      updateCountsAndStatus();
      showToast(`Voucher #${v.voucherNo} deleted`);
    });

    voucherTableBody.appendChild(tr);
  });

  updateCountsAndStatus();
}

// Form Events: Fast Tab Navigation & Auto-Conversion
amountNumInput.addEventListener('input', () => {
  const words = indianRupeesToWords(amountNumInput.value);
  amountWordsInput.value = words;
  receivedWordsInput.value = words;
  updateLivePreview();
});

amountWordsInput.addEventListener('input', () => {
  receivedWordsInput.value = amountWordsInput.value;
  updateLivePreview();
});

form.addEventListener('input', updateLivePreview);

form.querySelectorAll('input[name="paymentMode"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    setPaymentMode(getPaymentMode());
    updateLivePreview();
  });
});

// Save or Update Voucher
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = getFormSnapshot();
  const editId = editingIdInput.value;

  if (editId) {
    const idx = vouchers.findIndex((v) => v.id === editId);
    if (idx !== -1) {
      vouchers[idx] = {
        ...vouchers[idx],
        ...data,
        uploaded: false,
        updatedAt: new Date().toISOString()
      };
      showToast(`Voucher #${data.voucherNo} updated`);
    }
  } else {
    const newVoucher = {
      id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ...data,
      status: 'Not Checked',
      uploaded: false,
      createdAt: new Date().toISOString()
    };
    vouchers.unshift(newVoucher);
    selectedIds.add(newVoucher.id);
    showToast(`Voucher #${data.voucherNo} saved (Not Checked)`);
  }

  saveVouchers(vouchers);
  renderTable();
  resetFormToNew();
  voucherNoInput.focus();
});

btnResetForm.addEventListener('click', () => {
  resetFormToNew();
  voucherNoInput.focus();
});

// Search, Filter & Selection
searchInput.addEventListener('input', renderTable);
statusFilter.addEventListener('change', renderTable);

selectAllCheckbox.addEventListener('change', (e) => {
  const filtered = getFilteredVouchers();
  if (e.target.checked) {
    filtered.forEach((v) => selectedIds.add(v.id));
  } else {
    filtered.forEach((v) => selectedIds.delete(v.id));
  }
  renderTable();
});

btnSelectFour.addEventListener('click', () => {
  selectedIds.clear();
  const filtered = getFilteredVouchers();
  filtered.slice(0, 4).forEach((v) => selectedIds.add(v.id));
  renderTable();
  showToast(`Selected ${Math.min(4, filtered.length)} voucher(s) for 1 A4 sheet`);
});

// Print Preview & 4-Up A4 Printing
function openPrintPreview(targetVouchers) {
  if (!targetVouchers.length) {
    showToast('Select at least 1 voucher to print.');
    return;
  }
  buildFourUpA4Pages(printSheetArea, targetVouchers);
  buildFourUpA4Pages(printPreviewContainer, targetVouchers);
  printPreviewModal.classList.remove('hidden');
}

btnPrintSelected.addEventListener('click', () => {
  const chosen = vouchers.filter((v) => selectedIds.has(v.id));
  if (!chosen.length) {
    showToast('Please select vouchers from the table to print.');
    return;
  }
  openPrintPreview(chosen);
});

btnPrintSinglePreview.addEventListener('click', () => {
  const current = getFormSnapshot();
  if (!current.voucherNo && !current.payeeTo && !current.amountNum) {
    const firstFour = vouchers.slice(0, 4);
    if (!firstFour.length) {
      showToast('Enter voucher details or save a voucher first.');
      return;
    }
    openPrintPreview(firstFour);
    return;
  }
  openPrintPreview([current]);
});

btnTriggerPrint.addEventListener('click', () => {
  window.print();
});

// Google Sheets Upload & Pull
btnUploadSheet.addEventListener('click', async () => {
  if (!settings.appsScriptUrl) {
    sheetsModal.classList.remove('hidden');
    showToast('Please paste your Google Apps Script URL first.');
    return;
  }

  const pending = vouchers.filter((v) => !v.uploaded);
  if (!pending.length) {
    showToast('All vouchers are already uploaded to Google Sheet.');
    return;
  }

  const uploadBtnText = document.getElementById('uploadBtnText');
  btnUploadSheet.disabled = true;
  uploadBtnText.textContent = 'Uploading...';
  try {
    await uploadVouchersToSheet(settings.appsScriptUrl, pending);
    vouchers = vouchers.map((v) => (v.uploaded ? v : { ...v, uploaded: true }));
    saveVouchers(vouchers);
    renderTable();
    showToast(`Uploaded ${pending.length} voucher(s) to Google Sheet!`);
  } catch (err) {
    showToast(`Upload failed: ${err.message}`, 7000);
  } finally {
    btnUploadSheet.disabled = false;
    uploadBtnText.textContent = 'Upload On Sheet';
    updateCountsAndStatus();
  }
});

btnSaveSheetsUrl.addEventListener('click', () => {
  const url = appsScriptUrlInput.value.trim();
  settings.appsScriptUrl = url;
  saveSettings(settings);
  updateCountsAndStatus();
  sheetsModal.classList.add('hidden');
  showToast(url ? 'Google Sheet URL saved!' : 'Switched to Local Mode');
});

btnPullFromSheet.addEventListener('click', async () => {
  const url = appsScriptUrlInput.value.trim() || settings.appsScriptUrl;
  if (!url) {
    showToast('Enter a Google Apps Script URL first.');
    return;
  }
  btnPullFromSheet.disabled = true;
  btnPullFromSheet.textContent = 'Fetching...';
  try {
    const remote = await fetchVouchersFromSheet(url);
    const byId = new Map(vouchers.map((v) => [v.id, v]));
    remote.forEach((rv) => {
      if (rv.id) {
        byId.set(rv.id, { ...rv, uploaded: true });
      }
    });
    vouchers = Array.from(byId.values());
    saveVouchers(vouchers);
    renderTable();
    sheetsModal.classList.add('hidden');
    showToast(`Synced ${remote.length} voucher(s) from Google Sheet`);
  } catch (err) {
    showToast(`Fetch failed: ${err.message}`);
  } finally {
    btnPullFromSheet.disabled = false;
    btnPullFromSheet.textContent = 'Fetch from Sheet';
  }
});

// Modals Management
document.getElementById('btnManagePresets').addEventListener('click', () => presetsModal.classList.remove('hidden'));
document.getElementById('btnEditPresetsInline').addEventListener('click', () => presetsModal.classList.remove('hidden'));
document.getElementById('btnSheetsSetup').addEventListener('click', () => {
  appsScriptUrlInput.value = settings.appsScriptUrl || '';
  sheetsModal.classList.remove('hidden');
});

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.getAttribute('data-close-modal')).classList.add('hidden');
  });
});

presetAddForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('presetName').value.trim();
  const amount = Number(document.getElementById('presetAmount').value);
  const debit = document.getElementById('presetDebit').value.trim();
  if (!name || !amount) return;
  presets.push({ id: `p_${Date.now()}`, name, amount, debit });
  savePresets(presets);
  renderPresets();
  presetAddForm.reset();
});

// Initial Boot
renderPresets();
resetFormToNew();
renderTable();
