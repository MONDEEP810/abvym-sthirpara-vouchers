const VOUCHERS_KEY = 'abvym_sthirpara_vouchers_v1';
const PRESETS_KEY = 'abvym_sthirpara_presets_v1';
const SETTINGS_KEY = 'abvym_sthirpara_settings_v1';

const DEFAULT_PRESETS = [
  { id: 'p1', name: 'Indrajit Ghosh', amount: 210, debit: 'Repair & Maintenance' },
  { id: 'p2', name: 'Daily Milk & Tea', amount: 100, debit: 'Refreshment & Tea' },
  { id: 'p3', name: 'Caretaker Allowance', amount: 300, debit: 'Camp & Meeting Expenses' }
];

export function loadVouchers() {
  try {
    const raw = localStorage.getItem(VOUCHERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveVouchers(vouchers) {
  localStorage.setItem(VOUCHERS_KEY, JSON.stringify(vouchers));
}

export function loadPresets() {
  try {
    const raw = localStorage.getItem(PRESETS_KEY);
    if (!raw) {
      localStorage.setItem(PRESETS_KEY, JSON.stringify(DEFAULT_PRESETS));
      return [...DEFAULT_PRESETS];
    }
    return JSON.parse(raw);
  } catch {
    return [...DEFAULT_PRESETS];
  }
}

export function savePresets(presets) {
  localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : { appsScriptUrl: '' };
  } catch {
    return { appsScriptUrl: '' };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function getNextVoucherNumber(vouchers) {
  if (!vouchers.length) return '01';
  let maxNum = 0;
  for (const v of vouchers) {
    const parsed = parseInt(String(v.voucherNo).replace(/\D/g, ''), 10);
    if (!Number.isNaN(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  const next = maxNum + 1;
  return next < 10 ? `0${next}` : String(next);
}
