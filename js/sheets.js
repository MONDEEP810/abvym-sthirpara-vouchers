/**
 * Google Sheets sync client using a deployed Google Apps Script Web App.
 */

function validateScriptUrl(scriptUrl) {
  const url = (scriptUrl || '').trim();
  if (!url) {
    throw new Error('Google Apps Script URL is not configured.');
  }
  if (!url.startsWith('https://script.google.com/')) {
    throw new Error('URL must start with https://script.google.com/...');
  }
  if (url.endsWith('/edit')) {
    throw new Error('You pasted the editor URL (/edit). Please deploy as Web App and paste the /exec URL.');
  }
  if (url.endsWith('/dev')) {
    throw new Error('You pasted the test URL (/dev). Please use the deployed /exec URL.');
  }
  return url;
}

export async function fetchVouchersFromSheet(scriptUrl) {
  const cleanUrl = validateScriptUrl(scriptUrl);
  const url = `${cleanUrl}${cleanUrl.includes('?') ? '&' : '?'}action=getVouchers`;
  const response = await fetch(url, {
    method: 'GET',
    redirect: 'follow'
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch from Sheet (HTTP ${response.status})`);
  }

  const result = await response.json();
  if (!result.ok) {
    throw new Error(result.error || 'Unknown Google Sheet error');
  }
  return Array.isArray(result.vouchers) ? result.vouchers : [];
}

export async function uploadVouchersToSheet(scriptUrl, vouchers) {
  const cleanUrl = validateScriptUrl(scriptUrl);
  const body = JSON.stringify({
    action: 'upsertVouchers',
    vouchers
  });

  try {
    const response = await fetch(cleanUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body
    });

    if (!response.ok) {
      throw new Error(`Sheet upload failed (HTTP ${response.status})`);
    }

    const result = await response.json();
    if (!result.ok) {
      throw new Error(result.error || 'Unknown Google Sheet error');
    }
    return result;
  } catch (err) {
    // Google Apps Script 302 redirects on POST can trigger a CORS "Failed to fetch" in some browsers.
    // Check if GET works (proving the Web App is deployed with "Anyone" access), then send via no-cors and verify.
    if (err instanceof TypeError || /failed to fetch/i.test(err.message)) {
      try {
        await fetchVouchersFromSheet(cleanUrl);
      } catch {
        throw new Error(
          'Cannot reach Google Sheet. Check that the Web App URL ends with /exec and "Who has access" is set to "Anyone" in Apps Script Deploy settings.'
        );
      }

      await fetch(cleanUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body
      });

      // Verify uploaded IDs now appear in the sheet
      const remote = await fetchVouchersFromSheet(cleanUrl);
      const remoteIds = new Set(remote.map((r) => r.id));
      const allPresent = vouchers.every((v) => remoteIds.has(v.id));
      if (!allPresent) {
        throw new Error('Upload sent, but rows were not confirmed in the sheet. Please re-check your Apps Script Code.gs.');
      }
      return { ok: true, count: vouchers.length };
    }
    throw err;
  }
}
