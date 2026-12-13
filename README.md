# Personal Camera Fundraiser Website

A static, zero-build, single-page personal fundraiser site where supporters send contributions directly to your bank account via UPI — with no platform fees, no login, no backend, and no tracking.

---

## 1. How to Edit `config.js`

`config.js` is the **only file you need to edit**. Open it in any text editor (Notepad, VS Code, etc.) and keep the quotes and commas intact:

| Field | What it does |
|---|---|
| `name` | Your name, shown in the top header and inside UPI payment notes. |
| `upiId` | **Your real UPI ID** (e.g. `yourname@okaxis`). While it is still `"REPLACE@upi"`, payments and QR codes are disabled with a warning banner. |
| `title` | Two-line headline separated by `\|` (the second part renders in the green accent color). |
| `eyebrow` | Small monospace label above the headline (e.g. `// my first frame`). |
| `story` | Array of paragraphs explaining why you are raising funds. Add or edit strings inside the `[ ... ]` list. |
| `goalRupees` | Target amount in whole rupees (e.g. `131990`). Displayed with Indian digit grouping (`₹1,31,990`). |
| `raisedRupees` | Total rupees raised so far. **Update this by hand** after checking your bank app (unless you use `sheetCsvUrl` below). |
| `supporters` | Total number of contributors. **Update this by hand** (hidden on the page while `0`). |
| `presetAmounts` | Quick-select rupee buttons shown in the contribute section (e.g. `[100, 250, 500, 1000]`). |
| `uses` | Numbered cost breakdown (`01`, `02`, ...). Each item has `{ label: "...", amountRupees: 1234 }`. |
| `updates` | Progress updates shown newest-first. Uncomment or add `{ date: "15 Dec 2026", text: "..." }` entries inside `[ ... ]`. |
| `topSupporters` | Optional list of `{ name: "Rohan", amountRupees: 5000 }` entries. Sorted automatically into the Top 10 taped boxes (largest #1 down to #10). |
| `points` | Three short trust-point cards (`{ title: "...", text: "..." }`). |
| `productUrl` | Link to the camera listing ("See the exact camera"). Leave `""` to hide. |
| `portfolioUrl` | Optional Instagram or portfolio link ("See my work"). Hidden automatically when `""`. |
| `contactEmail` | Optional email address ("Contact me"). Hidden automatically when `""`. |
| `sheetCsvUrl` | Optional published Google Sheet CSV URL to update `raisedRupees` and `supporters` without re-uploading files (see Section 4). |

*(Tip: If you change the hero text, goal, or breakdown in `config.js`, `script.js` updates the page automatically on load using `config.js`.)*

### Quick Local Helper (`update.mjs`)
If you prefer not to edit `config.js` by hand, you can use the included Node script locally:

```sh
node update.mjs
```

It walks you through setting your `upiId`, updating `raisedRupees` and `supporters`, and adding a new update entry with today's date (or pass flags directly, e.g. `node update.mjs --upi yourname@okaxis --raised 1500 --supporters 3 --update "First milestone!"`). Note: you do not need to deploy `update.mjs` to Netlify or GitHub Pages.

---

## 2. Before Sharing: Required Checklist

1. **Put your real UPI ID** into `upiId` in `config.js` (replacing `"REPLACE@upi"`).
2. **Make a ₹1 test payment to yourself** (or ask a friend/family member to send ₹1 using both the **"Pay ₹1 with UPI app"** button on mobile and the **QR code** on a computer) to confirm the money lands in your bank account and your name appears correctly.

---

## 3. How to Deploy for Free

### Option A: Netlify Drop (Fastest, Drag & Drop)
1. Go to [https://app.netlify.com/drop](https://app.netlify.com/drop) (sign up for a free Netlify account if asked so your site stays live permanently).
2. Drag the entire `fundraiser` folder onto the drop zone.
3. Netlify gives you a live `https://...netlify.app` URL immediately.
4. Whenever you edit `config.js` later, open your site in Netlify > **Deploys** and drag the updated folder again (or use the Google Sheet option below so you don't need to re-deploy for total updates).

### Option B: GitHub Pages (Alternative)
1. Create a free public repository on GitHub (e.g. `camera-fundraiser`).
2. Upload `index.html`, `style.css`, `script.js`, and `config.js` (click **Add file > Upload files**).
3. Go to **Settings > Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**, pick `main` and `/ (root)`, then click **Save**.
5. Your page will be live at `https://<your-username>.github.io/camera-fundraiser/` within a minute or two.

---

## 4. Control Everything from Google Sheets

Your site is already connected to **Sony a6700 Fundraiser Tracker** via `sheetCsvUrl` in [config.js](file:///c:/Users/aditya%20prakash/Desktop/fundraiser/config.js). Everything on the page updates automatically from `Sheet1` (on page load and when switching back to the browser tab):

| Columns | What they control |
|---|---|
| `raised`, `supporters` (Row 2) | Progress bar total and supporter count |
| `update_date`, `update_text` (Rows 2+) | **Updates** section (displayed newest-first) |
| `supporter_name`, `supporter_amount` (Rows 2+) | **Top 10 Highest Supporters** taped boxes (auto-sorted largest `#01` to `#10`) |
| `use_label`, `use_amount` (Rows 2+) | **Where the money goes** breakdown (`01`, `02`, ...) |
| `point_title`, `point_text` (Rows 2+) | Three **Trust points** cards |
| `story_paragraph` (Rows 2+) | Story paragraphs under the headline |
| `setting_key`, `setting_value` (Rows 2+) | `name`, `upiId`, `eyebrow`, `title` (use `\|` for line break), `goalRupees`, `presetAmounts` (comma-separated, e.g. `100,250,500,1000`), `productUrl`, `portfolioUrl`, `contactEmail` |

If the Google Sheet ever fails to load, the page falls back silently to the values in [config.js](file:///c:/Users/aditya%20prakash/Desktop/fundraiser/config.js).

*(To link a brand-new sheet instead: create Row 1 headers above, click **File → Share → Publish to web → Comma-separated values (.csv)**, and paste the link into `sheetCsvUrl` in `config.js`.)*

---

## 5. Important Notes on Totals & Gifts

- **Totals are manual:** Because payments go straight from the supporter's UPI app to your bank account with no middleman, this website cannot see bank transactions. **Only count payments you have actually seen credited in your bank app.**
- **Contributions are personal gifts:** Money sent to an individual is a personal gift (not a registered charity donation and not tax-deductible). Keep a simple personal record (date, sender name/UTR, amount) of everything you receive.

---

## 6. Files in This Folder

- `index.html` — Page markup and strict Content-Security-Policy
- `style.css` — Theme tokens (dark + light) and responsive layout
- `script.js` — UPI link builder, validation, QR rendering, CSV parser, and UI logic
- `config.js` — Your editable configuration file
- `tests.html` — Browser unit tests for UPI encoding, validation, Indian rupee formatting, and CSV parsing
- `THEME.md` — Design tokens extracted from `https://www.school4geeks.com/`
- `reference/` — Reference screenshots at `375px` and `1280px` in dark and light mode
