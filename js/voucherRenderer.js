function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDateDDMMYYYY(isoDate) {
  if (!isoDate) return '';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(isoDate)) return isoDate;
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

const EMBLEM_SVG = `
  <svg viewBox="0 0 64 64" width="32" height="32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="32" cy="32" r="29" stroke="#111111" stroke-width="2" stroke-dasharray="3 2"/>
    <circle cx="32" cy="32" r="23.5" stroke="#111111" stroke-width="1.2"/>
    <path d="M32 15c-3.4 0-5.8 2.7-5.8 6 0 2.2 1.2 4.1 2.9 5.2L23.8 42h16.4l-5.3-15.8c1.7-1.1 2.9-3 2.9-5.2 0-3.3-2.4-6-5.8-6z" fill="#111111"/>
    <path d="M23.5 43.5h17v2.6h-17z" fill="#111111"/>
  </svg>
`;

/**
 * Renders the HTML for a single ABVYM Sthirpara Branch voucher slip.
 */
export function renderVoucherCardHtml(v) {
  const isCash = (v.paymentMode || 'Cash') === 'Cash';
  const amountDisplay = v.amountNum ? `${escapeHtml(v.amountNum)}/-` : '';
  const chequeNo = !isCash ? escapeHtml(v.chequeNo || '') : '';
  const chequeDated = !isCash ? escapeHtml(formatDateDDMMYYYY(v.chequeDated || '')) : '';
  const chequeBank = !isCash ? escapeHtml(v.chequeBank || '') : '';

  return `
    <div class="voucher-card">
      <div>
        <div class="v-header">
          <div class="v-emblem">${EMBLEM_SVG}</div>
          <div class="v-org-top">AKHIL BHARAT</div>
          <div class="v-org-main">VIVEKANANDA YUVA MAHAMANDAL</div>
          <div class="v-branch">STHIRPARA BRANCH</div>
          <div class="v-address">
            Sthirpara, P.O. Mondalpara, Dist. 24 Parganas (N),<br/>
            Pin - 743127, W.B.
          </div>
        </div>

        <div class="v-row v-row-split">
          <div class="v-split-item">
            <span class="v-label">Voucher No.</span>
            <span class="v-fill">${escapeHtml(v.voucherNo || '')}</span>
          </div>
          <div class="v-split-item">
            <span class="v-label">Date :</span>
            <span class="v-fill">${escapeHtml(formatDateDDMMYYYY(v.voucherDate || ''))}</span>
          </div>
        </div>

        <div class="v-row">
          <span class="v-label">Debit</span>
          <span class="v-fill">${escapeHtml(v.debitAccount || '')}</span>
          <span class="v-label-normal">A/c</span>
        </div>

        <div class="v-row">
          <span class="v-label">Pay Rupees (in words)</span>
          <span class="v-fill v-fill-wrap">${escapeHtml(v.amountWords || '')}</span>
        </div>

        <div class="v-row">
          <span class="v-label">To</span>
          <span class="v-fill">${escapeHtml(v.payeeTo || '')}</span>
        </div>

        <div class="v-row">
          <span class="v-label">By ${isCash ? '<span class="v-check-mark">&#10003;</span> ' : ''}Cash / ${!isCash ? '<span class="v-check-mark">&#10003;</span> ' : ''}Cheque No.</span>
          <span class="v-fill">${chequeNo}</span>
        </div>

        <div class="v-row v-row-split">
          <div class="v-split-item">
            <span class="v-label">dated</span>
            <span class="v-fill">${chequeDated}</span>
          </div>
          <div class="v-split-item">
            <span class="v-label">on</span>
            <span class="v-fill">${chequeBank}</span>
          </div>
        </div>

        <div class="v-row">
          <span class="v-label">On account of</span>
          <span class="v-fill v-fill-wrap">${escapeHtml(v.onAccountOf || '')}</span>
        </div>
      </div>

      <div>
        <div class="v-amount-sig-row">
          <div class="v-amount-box">
            <span>&#8377;</span>
            <span>${amountDisplay}</span>
          </div>
          <div class="v-sig-pair">
            <div class="v-sig-item">Treasurer</div>
            <div class="v-sig-item">Secretary</div>
          </div>
        </div>

        <div class="v-row">
          <span class="v-label">Received the sum of rupees</span>
          <span class="v-fill v-fill-wrap">${escapeHtml(v.receivedWords || v.amountWords || '')}</span>
        </div>

        <div class="v-receiver-sig">
          <div class="v-receiver-line"></div>
          <div>Receiver's Signature</div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Builds A4 pages (4 vouchers per page in a 2x2 grid) into a target container element.
 */
export function buildFourUpA4Pages(containerEl, vouchers) {
  containerEl.innerHTML = '';
  if (!vouchers.length) return;

  for (let i = 0; i < vouchers.length; i += 4) {
    const page = document.createElement('div');
    page.className = 'a4-page';
    const slice = vouchers.slice(i, i + 4);

    for (let slotIdx = 0; slotIdx < 4; slotIdx++) {
      const slot = document.createElement('div');
      if (slice[slotIdx]) {
        slot.className = 'a4-slot';
        slot.innerHTML = renderVoucherCardHtml(slice[slotIdx]);
      } else {
        slot.className = 'a4-slot a4-slot-empty';
      }
      page.appendChild(slot);
    }
    containerEl.appendChild(page);
  }
}
