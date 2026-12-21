/**
 * Google Sheets sync client using a deployed Google Apps Script Web App.
 */
export async function uploadVouchersToSheet(scriptUrl, vouchers) {
  if (!scriptUrl) {
    throw new Error('Google Apps Script URL is not configured.');
  }

  const response = await fetch(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'upsertVouchers',
      vouchers
    })
  });

  if (!response.ok) {
    throw new Error(`Sheet upload failed (HTTP ${response.status})`);
  }

  const result = await response.json();
  if (!result.ok) {
    throw new Error(result.error || 'Unknown Google Sheet error');
  }
  return result;
}

export async function fetchVouchersFromSheet(scriptUrl) {
  if (!scriptUrl) {
    throw new Error('Google Apps Script URL is not configured.');
  }

  const url = `${scriptUrl}${scriptUrl.includes('?') ? '&' : '?'}action=getVouchers`;
  const response = await fetch(url, { method: 'GET' });
  if (!response.ok) {
    throw new Error(`Failed to fetch from Sheet (HTTP ${response.status})`);
  }

  const result = await response.json();
  if (!result.ok) {
    throw new Error(result.error || 'Unknown Google Sheet error');
  }
  return Array.isArray(result.vouchers) ? result.vouchers : [];
}
