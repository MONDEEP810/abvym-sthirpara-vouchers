# ABVYM Sthirpara Branch — Digital Voucher System

A lightweight, keyboard-friendly web application for **Akhil Bharat Vivekananda Yuva Mahamandal (Sthirpara Branch)** to digitize paper vouchers, sync them to a Google Spreadsheet, and print **4 vouchers per A4 sheet** for authority signatures.

## Features
- **Exact Voucher Layout**: Matches the Sthirpara Branch paper voucher (`Voucher No.`, `Date`, `Debit A/c`, `Pay Rupees (in words)`, `To`, `By Cash / Cheque No. / dated / on`, `On account of`, `₹` box, `Treasurer`, `Secretary`, `Received the sum of rupees`, and `Receiver's Signature`).
- **Fast Tab Navigation**: Designed for rapid data entry on laptop or mobile using the `Tab` key.
- **Auto Number-to-Words**: Automatically converts ₹ amounts into Indian Rupees in words (e.g. `210` → `Two Hundred Ten only`).
- **Daily Money Providers (Quick Presets)**: One-click chips to auto-fill regular provider names, amounts, and debit accounts.
- **Status Tracking**: New entries default to **Not Checked** and can be toggled to **Checked** or edited anytime.
- **Upload On Sheet**: Syncs pending/edited entries directly to Google Sheets via Google Apps Script.
- **4-Up A4 Printing**: Prints 4 vouchers per A4 page (2×2 grid with dashed cut lines).

## Deploy to GitHub Pages
1. Create a new repository on GitHub and push the contents of this folder.
2. In your GitHub repository, go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
4. Open the published GitHub Pages URL on any laptop or mobile browser.

## Connect Google Spreadsheet
1. Open your Google Spreadsheet → **Extensions → Apps Script**.
2. Copy the code from `google-apps-script/Code.gs` and paste it into the script editor.
3. Click **Deploy → New deployment → Web app**, set **Execute as: Me** and **Who has access: Anyone**.
4. Copy the Web App URL, click **Google Sheet Setup** in the app's top bar, and paste the URL.
