import config from './config.js';

export const UPI_ID_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
export const PLACEHOLDER_UPI_ID = 'REPLACE@upi';
export const MIN_AMOUNT_RUPEES = 1;
export const MAX_AMOUNT_RUPEES = 100000;
export const MAX_NOTE_LENGTH = 40;

export const UPI_APPS = [
  { id: 'gpay', label: 'Google Pay', scheme: 'tez://upi/pay', androidPackage: 'com.google.android.apps.nbu.paisa.user' },
  { id: 'phonepe', label: 'PhonePe', scheme: 'phonepe://pay', androidPackage: 'com.phonepe.app' },
  { id: 'paytm', label: 'Paytm', scheme: 'paytmmp://pay', androidPackage: 'net.one97.paytm' },
  { id: 'bhim', label: 'BHIM', scheme: 'bhim://upi/pay', androidPackage: 'in.org.npci.upiapp' },
  { id: 'cred', label: 'CRED', scheme: 'credpay://upi/pay', androidPackage: 'com.dreamplug.androidapp' },
  { id: 'amazon', label: 'Amazon Pay', scheme: 'upi://pay', androidPackage: 'in.amazon.mShop.android.shopping' },
  { id: 'whatsapp', label: 'WhatsApp', scheme: 'whatsapp://pay', androidPackage: 'com.whatsapp' },
  { id: 'all', label: 'Other UPI app', scheme: 'upi://pay', androidPackage: '' }
];

/**
 * Validate a UPI Virtual Payment Address and reject the default placeholder.
 * @param {string} upiId
 * @returns {boolean}
 */
export function isValidUpiId(upiId) {
  if (typeof upiId !== 'string') return false;
  const trimmed = upiId.trim();
  if (!trimmed || trimmed === PLACEHOLDER_UPI_ID) return false;
  return UPI_ID_REGEX.test(trimmed);
}

/**
 * Parse and validate an integer rupee amount between 1 and 100000.
 * Rejects decimals, negatives, exponents, whitespace-only, and out-of-range values.
 * @param {string|number} raw
 * @returns {number|null}
 */
export function parseValidAmount(raw) {
  if (typeof raw === 'number') {
    if (!Number.isInteger(raw)) return null;
    return raw >= MIN_AMOUNT_RUPEES && raw <= MAX_AMOUNT_RUPEES ? raw : null;
  }
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^[0-9]+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value)) return null;
  return value >= MIN_AMOUNT_RUPEES && value <= MAX_AMOUNT_RUPEES ? value : null;
}

/**
 * Format a numeric amount to exactly 2 decimal places for UPI links.
 * @param {number} amount
 * @returns {string}
 */
export function formatUpiAmount(amount) {
  return (Math.round(Number(amount) * 100) / 100).toFixed(2);
}

/**
 * Strip special characters from payer name so it is safe inside a UPI note.
 * @param {string} raw
 * @returns {string}
 */
export function sanitizePayerName(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[^a-zA-Z0-9 .-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NOTE_LENGTH - 10);
}

/**
 * Build the UPI transaction note ("Support" or "Support - <name>"), max 40 chars.
 * @param {string} payerName
 * @returns {string}
 */
export function buildUpiNote(payerName) {
  const clean = sanitizePayerName(payerName);
  if (!clean) return 'Support';
  return `Support - ${clean}`.slice(0, MAX_NOTE_LENGTH);
}

/**
 * Build an encoded UPI deep link. Spaces are encoded as %20, never +.
 * Returns null if UPI ID or amount is invalid.
 * @param {{ upiId: string, name: string, amount: string|number, note?: string, scheme?: string }} params
 * @returns {string|null}
 */
export function buildUpiLink({ upiId, name, amount, note = 'Support', scheme = 'upi://pay' }) {
  if (!isValidUpiId(upiId)) return null;
  const validAmount = parseValidAmount(amount);
  if (validAmount === null) return null;

  const pa = encodeURIComponent(upiId.trim());
  const pn = encodeURIComponent(typeof name === 'string' ? name.trim() : '');
  const am = encodeURIComponent(formatUpiAmount(validAmount));
  const rawNote = typeof note === 'string' && note.trim() ? note.trim().slice(0, MAX_NOTE_LENGTH) : 'Support';
  const tn = encodeURIComponent(rawNote);
  const base = typeof scheme === 'string' && scheme.trim() ? scheme.trim() : 'upi://pay';

  return `${base}?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}

/**
 * Build an app-specific UPI deep link.
 * On Android, uses Chrome's intent:// URI targeting the specific app package so one default app
 * (such as WhatsApp) does not hijack every payment click. On iOS/other platforms, uses the app scheme.
 * @param {{ upiId: string, name: string, amount: string|number, note?: string, app: { id: string, label: string, scheme: string, androidPackage?: string }, isAndroid?: boolean, fallbackUrl?: string }} params
 * @returns {string|null}
 */
export function buildUpiAppLink({ upiId, name, amount, note = 'Support', app, isAndroid = false, fallbackUrl = '' }) {
  if (!app) return buildUpiLink({ upiId, name, amount, note });
  const generic = buildUpiLink({ upiId, name, amount, note, scheme: app.scheme });
  if (!generic) return null;

  if (isAndroid && app.androidPackage) {
    const qIndex = generic.indexOf('?');
    const query = qIndex !== -1 ? generic.slice(qIndex + 1) : '';
    const fallbackPart = fallbackUrl
      ? `S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};`
      : '';
    return `intent://pay?${query}#Intent;scheme=upi;package=${app.androidPackage};${fallbackPart}end`;
  }

  return generic;
}

/**
 * Compute remaining rupees needed to reach the goal (clamped at 0).
 * @param {number} goalRupees
 * @param {number} raisedRupees
 * @returns {number}
 */
export function computeRemainingRupees(goalRupees, raisedRupees) {
  const goal = Math.max(0, Math.round(Number(goalRupees) || 0));
  const raised = Math.max(0, Math.round(Number(raisedRupees) || 0));
  return Math.max(0, goal - raised);
}

const indianNumberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0
});

/**
 * Format an integer rupee value with Indian digit grouping (e.g. 131990 -> ₹1,31,990).
 * @param {number} amount
 * @returns {string}
 */
export function formatRupees(amount) {
  const safe = Number.isFinite(Number(amount)) ? Math.max(0, Math.round(Number(amount))) : 0;
  return `₹${indianNumberFormatter.format(safe)}`;
}

/**
 * Validate an external http/https URL (rejects javascript:, data:, etc.).
 * @param {string} raw
 * @returns {string}
 */
export function sanitizeHttpUrl(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
  } catch {
    return '';
  }
}

/**
 * Normalize, sort descending by amount, and cap at the top 10 highest supporters.
 * @param {Array<{ name: string, amountRupees: number }>} list
 * @param {number} limit
 * @returns {Array<{ name: string, amountRupees: number }>}
 */
export function getTopSupporters(list, limit = 10) {
  if (!Array.isArray(list)) return [];
  const valid = [];
  for (let i = 0; i < list.length; i += 1) {
    const entry = list[i];
    if (!entry || typeof entry.name !== 'string') continue;
    const name = entry.name.trim();
    const amount = Number(entry.amountRupees);
    if (!name || !Number.isFinite(amount) || amount <= 0) continue;
    valid.push({ name, amountRupees: Math.round(amount), _idx: i });
  }
  valid.sort((a, b) => (b.amountRupees - a.amountRupees) || (a._idx - b._idx));
  return valid.slice(0, limit).map(({ name, amountRupees }) => ({ name, amountRupees }));
}

/**
 * Parse a single RFC-4180 CSV line into trimmed fields.
 * @param {string} line
 * @returns {string[]}
 */
function parseCsvRow(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

/**
 * Split full CSV text into logical records, respecting newlines inside quoted cells.
 * @param {string} csvText
 * @returns {string[][]}
 */
function parseCsvRecords(csvText) {
  const records = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      current += ch;
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && csvText[i + 1] === '\n') i += 1;
      if (current.trim().length > 0) records.push(parseCsvRow(current));
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0) records.push(parseCsvRow(current));
  return records;
}

/**
 * Parse a non-negative rupee cell value from Google Sheets (handles `11000`, `11,000`, `₹11,000`, `11000.00`).
 * Rejects negatives and non-numeric strings.
 * @param {string} raw
 * @returns {number|null}
 */
export function parseSheetRupeeCell(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  let cleaned = String(raw).trim();
  if (!cleaned || cleaned.startsWith('-')) return null;
  cleaned = cleaned.replace(/^₹\s*/u, '').replace(/^Rs\.?\s*/i, '').replace(/,/g, '').trim();
  if (/^[0-9]+(\.0+)?$/.test(cleaned)) {
    const val = Number(cleaned);
    return Number.isSafeInteger(val) && val >= 0 ? val : null;
  }
  return null;
}

/**
 * Parse a published Google Sheet CSV with header row `raised,supporters` and optional
 * columns for updates, top supporters, breakdown (`use_label,use_amount`), trust points
 * (`point_title,point_text`), story (`story_paragraph`), and scalar settings
 * (`setting_key,setting_value`).
 * Returns null if missing, malformed, or negative.
 * @param {string} csvText
 */
export function parseSheetCsv(csvText) {
  if (typeof csvText !== 'string') return null;
  const cleaned = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return null;

  const rows = parseCsvRecords(cleaned);
  if (rows.length < 2) return null;

  const headers = rows[0].map((h) => h.toLowerCase());
  const raisedIdx = headers.indexOf('raised');
  const supportersIdx = headers.indexOf('supporters');
  if (raisedIdx === -1 || supportersIdx === -1) return null;

  const firstData = rows[1];
  if (firstData.length <= Math.max(raisedIdx, supportersIdx)) return null;

  const raisedRupees = parseSheetRupeeCell(firstData[raisedIdx]);
  const rawSupporters = firstData[supportersIdx].replace(/,/g, '').trim();
  if (raisedRupees === null || !/^[0-9]+$/.test(rawSupporters)) return null;

  const supporters = Number(rawSupporters);
  if (!Number.isSafeInteger(supporters)) return null;

  const dateIdx = headers.indexOf('update_date') !== -1 ? headers.indexOf('update_date') : headers.indexOf('date');
  const textIdx = headers.indexOf('update_text') !== -1 ? headers.indexOf('update_text') : headers.indexOf('update');
  const supporterNameIdx = headers.indexOf('supporter_name');
  const supporterAmountIdx = headers.indexOf('supporter_amount');
  const useLabelIdx = headers.indexOf('use_label');
  const useAmountIdx = headers.indexOf('use_amount');
  const pointTitleIdx = headers.indexOf('point_title');
  const pointTextIdx = headers.indexOf('point_text');
  const storyIdx = headers.indexOf('story_paragraph');
  const keyIdx = headers.indexOf('setting_key');
  const valIdx = headers.indexOf('setting_value');

  const updates = [];
  const rawTopSupporters = [];
  const uses = [];
  const points = [];
  const story = [];
  const settings = {};

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];

    if (textIdx !== -1) {
      const text = (row[textIdx] || '').trim();
      if (text) {
        const date = dateIdx !== -1 ? (row[dateIdx] || '').trim() : '';
        updates.push({ date, text });
      }
    }

    if (supporterNameIdx !== -1 && supporterAmountIdx !== -1) {
      const sName = (row[supporterNameIdx] || '').trim();
      const sAmount = parseSheetRupeeCell(row[supporterAmountIdx] || '');
      if (sName && sAmount !== null && sAmount > 0) {
        rawTopSupporters.push({ name: sName, amountRupees: sAmount });
      }
    }

    if (useLabelIdx !== -1 && useAmountIdx !== -1) {
      const label = (row[useLabelIdx] || '').trim();
      const amountRupees = parseSheetRupeeCell(row[useAmountIdx] || '');
      if (label && amountRupees !== null) {
        uses.push({ label, amountRupees });
      }
    }

    if (pointTitleIdx !== -1 && pointTextIdx !== -1) {
      const title = (row[pointTitleIdx] || '').trim();
      const text = (row[pointTextIdx] || '').trim();
      if (title || text) {
        points.push({ title, text });
      }
    }

    if (storyIdx !== -1) {
      const paragraph = (row[storyIdx] || '').trim();
      if (paragraph) story.push(paragraph);
    }

    if (keyIdx !== -1 && valIdx !== -1) {
      const key = (row[keyIdx] || '').trim();
      const val = row[valIdx] !== undefined ? String(row[valIdx]).trim() : '';
      if (key) settings[key] = val;
    }
  }

  return {
    raisedRupees,
    supporters,
    updates,
    hasUpdatesColumn: textIdx !== -1,
    topSupporters: getTopSupporters(rawTopSupporters, 10),
    hasSupportersColumn: supporterNameIdx !== -1 && supporterAmountIdx !== -1,
    uses,
    hasUsesColumn: useLabelIdx !== -1 && useAmountIdx !== -1,
    points,
    hasPointsColumn: pointTitleIdx !== -1 && pointTextIdx !== -1,
    story,
    hasStoryColumn: storyIdx !== -1,
    settings
  };
}

/**
 * Merge parsed Google Sheet overrides on top of base config cleanly.
 * @param {object} baseConfig
 * @param {ReturnType<typeof parseSheetCsv>} parsed
 * @returns {object}
 */
export function applySheetDataToConfig(baseConfig, parsed) {
  if (!parsed) return { ...baseConfig };

  const next = {
    ...baseConfig,
    raisedRupees: parsed.raisedRupees,
    supporters: parsed.supporters
  };

  const s = parsed.settings || {};
  if (typeof s.name === 'string' && s.name.trim()) next.name = s.name.trim();
  if (typeof s.upiId === 'string' && s.upiId.trim()) next.upiId = s.upiId.trim();
  if (typeof s.eyebrow === 'string' && s.eyebrow.trim()) next.eyebrow = s.eyebrow.trim();
  if (typeof s.title === 'string' && s.title.trim()) next.title = s.title.trim();

  if (typeof s.goalRupees === 'string') {
    const goalRaw = s.goalRupees.replace(/,/g, '').trim();
    if (/^[0-9]+$/.test(goalRaw) && Number(goalRaw) > 0) {
      next.goalRupees = Number(goalRaw);
    }
  }

  if (typeof s.presetAmounts === 'string' && s.presetAmounts.trim()) {
    const parsedPresets = s.presetAmounts
      .split(',')
      .map((part) => parseValidAmount(part))
      .filter((n) => n !== null);
    if (parsedPresets.length > 0) {
      next.presetAmounts = parsedPresets;
    }
  }

  if (Object.prototype.hasOwnProperty.call(s, 'productUrl')) {
    next.productUrl = sanitizeHttpUrl(s.productUrl);
  }
  if (Object.prototype.hasOwnProperty.call(s, 'portfolioUrl')) {
    next.portfolioUrl = sanitizeHttpUrl(s.portfolioUrl);
  }
  if (Object.prototype.hasOwnProperty.call(s, 'contactEmail')) {
    const email = s.contactEmail.trim();
    next.contactEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '';
  }

  if (parsed.hasStoryColumn && parsed.story.length > 0) next.story = parsed.story;
  if (parsed.hasUsesColumn && parsed.uses.length > 0) next.uses = parsed.uses;
  if (parsed.hasPointsColumn && parsed.points.length > 0) next.points = parsed.points;
  if (parsed.hasUpdatesColumn) next.updates = parsed.updates;
  if (parsed.hasSupportersColumn) next.topSupporters = parsed.topSupporters;

  return next;
}

/* ============================================================================
 * DOM & Application Logic
 * ============================================================================ */

const THEME_STORAGE_KEY = 'fundraiser:theme';
const THEME_BG_DARK = '#151412';
const THEME_BG_LIGHT = '#f9efcc';

let activeConfig = { ...config };
let qrTimer = null;
let lastSheetFetchAt = 0;

function getStoredTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return 'dark';
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);

  const toggleBtn = document.getElementById('theme-toggle');
  if (toggleBtn) {
    toggleBtn.setAttribute('aria-pressed', String(isDark));
    toggleBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }

  const activeThemeMeta = document.getElementById('theme-color-active');
  if (activeThemeMeta) {
    activeThemeMeta.setAttribute('content', isDark ? THEME_BG_DARK : THEME_BG_LIGHT);
  }
}

function initThemeToggle() {
  let currentTheme = getStoredTheme();
  applyTheme(currentTheme);

  const toggleBtn = document.getElementById('theme-toggle');
  if (!toggleBtn) return;

  toggleBtn.addEventListener('click', () => {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(currentTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, currentTheme);
    } catch {
      // Ignore storage access errors
    }
  });
}

function createCheckIcon() {
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('check-icon');

  const path = document.createElementNS(svgNS, 'path');
  path.setAttribute('d', 'M20 6 9 17l-5-5');
  svg.appendChild(path);
  return svg;
}

async function copyText(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to selection fallback
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

function showCopiedFeedback(button, defaultText, liveRegion, announcement) {
  const label = document.createElement('span');
  label.textContent = 'Copied';
  button.replaceChildren(createCheckIcon(), label);
  if (liveRegion) {
    liveRegion.textContent = announcement;
  }
  window.clearTimeout(button._copyTimer);
  button._copyTimer = window.setTimeout(() => {
    button.textContent = defaultText;
  }, 2000);
}

function createIndustryCard(item, tintIndex, isClone) {
  const cleanHandle = typeof item.handle === 'string' ? item.handle.trim() : '';
  const handleSlug = cleanHandle.replace(/^@/, '');
  const canLink = Boolean(handleSlug && /^[a-zA-Z0-9._]+$/.test(handleSlug));

  const card = document.createElement(canLink ? 'a' : 'div');
  card.className = `industry-card tint-${tintIndex % 9}${isClone ? ' is-clone' : ''}`;
  if (canLink) {
    card.href = `https://www.instagram.com/${encodeURIComponent(handleSlug)}/`;
    card.target = '_blank';
    card.rel = 'noopener noreferrer';
    if (isClone) card.tabIndex = -1;
  }
  if (isClone) card.setAttribute('aria-hidden', 'true');

  const meta = document.createElement('div');
  meta.className = 'industry-meta';

  const handleEl = document.createElement('span');
  handleEl.textContent = cleanHandle || item.role || 'Creator';

  const roleEl = document.createElement('span');
  roleEl.textContent = cleanHandle && item.role ? item.role : '';

  meta.append(handleEl, roleEl);

  const nameEl = document.createElement('div');
  nameEl.className = 'industry-name';
  nameEl.textContent = item.name || '';

  card.append(meta, nameEl);

  if (item.note && item.note.trim()) {
    const noteEl = document.createElement('p');
    noteEl.className = 'industry-note';
    noteEl.textContent = `"${item.note.trim()}"`;
    card.appendChild(noteEl);
  }

  return card;
}

function renderIndustrySupporters() {
  const block = document.getElementById('industry-block');
  const container = document.getElementById('industry-lines');
  if (!block || !container) return;

  const list = Array.isArray(activeConfig.industrySupporters)
    ? activeConfig.industrySupporters.filter((p) => p && typeof p.name === 'string' && p.name.trim())
    : [];

  if (list.length === 0) {
    block.hidden = true;
    container.replaceChildren();
    return;
  }

  block.hidden = false;
  const midpoint = Math.ceil(list.length / 2);
  const rows = list.length > 3 ? [list.slice(0, midpoint), list.slice(midpoint)] : [list];

  const frag = document.createDocumentFragment();
  rows.forEach((rowItems, rowIndex) => {
    const marquee = document.createElement('div');
    marquee.className = 'industry-marquee';

    const track = document.createElement('div');
    track.className = `industry-track ${rowIndex % 2 === 0 ? 'dir-left' : 'dir-right'}`;

    const baseOffset = rowIndex * midpoint;
    rowItems.forEach((item, idx) => {
      track.appendChild(createIndustryCard(item, baseOffset + idx, false));
    });
    // Duplicate items once for seamless -50% infinite marquee loop
    rowItems.forEach((item, idx) => {
      track.appendChild(createIndustryCard(item, baseOffset + idx, true));
    });

    marquee.appendChild(track);
    frag.appendChild(marquee);
  });

  container.replaceChildren(frag);
}

function renderHero() {
  const headerName = document.getElementById('header-name');
  if (headerName) headerName.textContent = activeConfig.name;

  const eyebrow = document.getElementById('hero-eyebrow');
  if (eyebrow) eyebrow.textContent = activeConfig.eyebrow;

  const [line1 = '', ...restTitle] = String(activeConfig.title || '').split('|');
  const line2 = restTitle.join(' | ');
  const line1El = document.getElementById('hero-line-1');
  const line2El = document.getElementById('hero-line-2');
  if (line1El) line1El.textContent = line1.trim();
  if (line2El) {
    line2El.textContent = line2.trim();
    line2El.hidden = !line2.trim();
  }

  const storyContainer = document.getElementById('story-container');
  if (storyContainer && Array.isArray(activeConfig.story)) {
    const frag = document.createDocumentFragment();
    for (const paragraph of activeConfig.story) {
      const p = document.createElement('p');
      p.textContent = paragraph;
      frag.appendChild(p);
    }
    storyContainer.replaceChildren(frag);
  }

  const productLink = document.getElementById('product-link');
  if (productLink) {
    const safeProduct = sanitizeHttpUrl(activeConfig.productUrl);
    if (safeProduct) {
      productLink.href = safeProduct;
      productLink.hidden = false;
    } else {
      productLink.hidden = true;
    }
  }

  const portfolioLink = document.getElementById('portfolio-link');
  if (portfolioLink) {
    const safePortfolio = sanitizeHttpUrl(activeConfig.portfolioUrl);
    if (safePortfolio) {
      portfolioLink.href = safePortfolio;
      portfolioLink.hidden = false;
    } else {
      portfolioLink.hidden = true;
    }
  }

  const contactLink = document.getElementById('contact-link');
  if (contactLink) {
    const email = typeof activeConfig.contactEmail === 'string' ? activeConfig.contactEmail.trim() : '';
    if (email) {
      contactLink.href = `mailto:${email}`;
      contactLink.hidden = false;
    } else {
      contactLink.hidden = true;
    }
  }
}

function renderProgress() {
  const goal = Math.max(1, Number(activeConfig.goalRupees) || 1);
  const raised = Math.max(0, Number(activeConfig.raisedRupees) || 0);
  const rawPercent = (raised / goal) * 100;
  const displayPercent = raised > 0 && rawPercent < 1 ? 1 : Math.round(rawPercent);
  const cappedPercent = Math.min(100, Math.max(0, rawPercent));

  const raisedEl = document.getElementById('raised-amount');
  const goalEl = document.getElementById('goal-label');
  const remainingEl = document.getElementById('remaining-amount');
  const trackEl = document.getElementById('progress-track');
  const fillEl = document.getElementById('progress-fill');
  const percentEl = document.getElementById('percent-funded');
  const supportersEl = document.getElementById('supporters-count');
  const reachedEl = document.getElementById('goal-reached-note');

  const remaining = computeRemainingRupees(goal, raised);
  if (raisedEl) raisedEl.textContent = formatRupees(raised);
  if (goalEl) goalEl.textContent = `of ${formatRupees(goal)} goal`;
  if (remainingEl) {
    remainingEl.textContent = `${formatRupees(remaining)} left`;
    remainingEl.classList.toggle('is-reached', remaining === 0);
  }
  if (percentEl) percentEl.textContent = `${displayPercent}% funded`;

  if (trackEl) {
    trackEl.setAttribute('aria-valuenow', String(Math.round(cappedPercent)));
  }
  if (fillEl) {
    requestAnimationFrame(() => {
      fillEl.style.width = `${cappedPercent.toFixed(2)}%`;
    });
  }

  if (supportersEl) {
    const count = Math.max(0, Math.round(Number(activeConfig.supporters) || 0));
    if (count > 0) {
      supportersEl.textContent = `${count} ${count === 1 ? 'supporter' : 'supporters'}`;
      supportersEl.hidden = false;
    } else {
      supportersEl.hidden = true;
    }
  }

  if (reachedEl) {
    reachedEl.hidden = raised < goal;
  }
}

function renderTopSupporters() {
  const container = document.getElementById('top-supporters-container');
  if (!container) return;

  const top10 = getTopSupporters(activeConfig.topSupporters, 10);
  if (top10.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'updates-empty';
    empty.textContent = 'No supporters yet. The top 10 contributors will appear here.';
    container.replaceChildren(empty);
    return;
  }

  const board = document.createElement('div');
  board.className = 'supporters-board';
  board.setAttribute('role', 'list');
  board.setAttribute('aria-label', 'Top 10 highest supporters');

  top10.forEach((supporter, index) => {
    const rank = index + 1;
    const box = document.createElement('div');
    box.className = `supporter-box rank-${rank}`;
    box.setAttribute('role', 'listitem');

    const top = document.createElement('div');
    top.className = 'supporter-top';

    const rankEl = document.createElement('span');
    rankEl.className = 'supporter-rank tabular';
    rankEl.textContent = `#${String(rank).padStart(2, '0')}`;

    const amountEl = document.createElement('span');
    amountEl.className = 'supporter-amount tabular';
    amountEl.textContent = formatRupees(supporter.amountRupees);

    top.append(rankEl, amountEl);

    const nameEl = document.createElement('div');
    nameEl.className = 'supporter-name';
    nameEl.textContent = supporter.name;

    box.append(top, nameEl);
    board.appendChild(box);
  });

  container.replaceChildren(board);
}

function renderTrustPoints() {
  const grid = document.getElementById('trust-grid');
  if (!grid || !Array.isArray(activeConfig.points)) return;

  const frag = document.createDocumentFragment();
  for (const point of activeConfig.points) {
    const card = document.createElement('div');
    card.className = 'trust-item';

    const title = document.createElement('h3');
    title.className = 'trust-title';
    title.textContent = point.title;

    const text = document.createElement('p');
    text.className = 'trust-text';
    text.textContent = point.text;

    card.append(title, text);
    frag.appendChild(card);
  }
  grid.replaceChildren(frag);
}

function renderUses() {
  const list = document.getElementById('uses-list');
  if (!list || !Array.isArray(activeConfig.uses)) return;

  const frag = document.createDocumentFragment();
  activeConfig.uses.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'uses-item';

    const left = document.createElement('div');
    left.className = 'uses-left';

    const idx = document.createElement('span');
    idx.className = 'uses-index tabular';
    idx.textContent = String(index + 1).padStart(2, '0');

    const label = document.createElement('span');
    label.className = 'uses-label';
    label.textContent = item.label;

    left.append(idx, label);

    const amount = document.createElement('span');
    amount.className = 'uses-amount tabular';
    amount.textContent = formatRupees(item.amountRupees);

    li.append(left, amount);
    frag.appendChild(li);
  });
  list.replaceChildren(frag);
}

function renderUpdates() {
  const container = document.getElementById('updates-container');
  if (!container) return;

  const updates = Array.isArray(activeConfig.updates) ? activeConfig.updates : [];
  if (updates.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'updates-empty';
    empty.textContent = 'No updates yet. The first concert photos will appear here.';
    container.replaceChildren(empty);
    return;
  }

  // Display newest first
  const ordered = [...updates].reverse();
  const list = document.createElement('ul');
  list.className = 'updates-list';

  for (const entry of ordered) {
    const li = document.createElement('li');
    li.className = 'update-item';

    const dateEl = document.createElement('span');
    dateEl.className = 'eyebrow';
    dateEl.textContent = entry.date || '';

    const textEl = document.createElement('p');
    textEl.className = 'update-text';
    textEl.textContent = entry.text || '';

    li.append(dateEl, textEl);
    list.appendChild(li);
  }
  container.replaceChildren(list);
}

function renderQr(upiUri) {
  const qrBlock = document.getElementById('qr-block');
  const qrCodeEl = document.getElementById('qr-code');
  if (!qrBlock || !qrCodeEl) return;
  if (!upiUri || typeof window.QRCode !== 'function') {
    qrBlock.hidden = true;
    return;
  }
  qrBlock.hidden = false;
  qrCodeEl.replaceChildren();
  new window.QRCode(qrCodeEl, {
    text: upiUri,
    width: 180,
    height: 180,
    colorDark: '#151412',
    colorLight: '#ffffff',
    correctLevel: window.QRCode.CorrectLevel.M
  });
}

function buildMissingAppFallbackUrl(appId) {
  if (typeof window === 'undefined' || !window.location) return '';
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('upi_missing', appId);
    url.hash = 'contribute';
    return url.href;
  } catch {
    return '';
  }
}

function renderUpiAppLinks(validAmount, note) {
  const container = document.getElementById('upi-app-links');
  if (!container) return;

  if (validAmount === null || !isValidUpiId(activeConfig.upiId)) {
    container.replaceChildren();
    return;
  }

  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || '');
  const frag = document.createDocumentFragment();
  for (const app of UPI_APPS) {
    const fallbackUrl = isAndroid && app.androidPackage ? buildMissingAppFallbackUrl(app.id) : '';
    const uri = buildUpiAppLink({
      upiId: activeConfig.upiId,
      name: activeConfig.name,
      amount: validAmount,
      note,
      app,
      isAndroid,
      fallbackUrl
    });
    if (!uri) continue;

    const a = document.createElement('a');
    a.className = 'upi-app-pill';
    a.href = uri;
    a.textContent = app.label;
    a.dataset.appId = app.id;
    frag.appendChild(a);
  }
  container.replaceChildren(frag);
}

function updatePaymentControls() {
  const upiValid = isValidUpiId(activeConfig.upiId);
  const amountInput = document.getElementById('custom-amount');
  const amountError = document.getElementById('amount-error');
  const payerInput = document.getElementById('payer-name');
  const payLink = document.getElementById('pay-link');
  const chooser = document.getElementById('upi-app-chooser');
  const qrBlock = document.getElementById('qr-block');
  const presetButtons = document.querySelectorAll('#preset-pills .preset-pill');

  if (!upiValid) {
    window.clearTimeout(qrTimer);
    if (qrBlock) qrBlock.hidden = true;
    if (chooser) chooser.hidden = true;
    renderUpiAppLinks(null, 'Support');
    if (payLink) {
      payLink.removeAttribute('href');
      payLink.setAttribute('aria-disabled', 'true');
      payLink.setAttribute('aria-expanded', 'false');
      payLink.textContent = 'Pay with UPI app';
    }
    return;
  }

  const rawAmount = amountInput ? amountInput.value : '';
  const validAmount = parseValidAmount(rawAmount);
  const payerName = payerInput ? payerInput.value : '';
  const note = buildUpiNote(payerName);

  for (const btn of presetButtons) {
    const active = validAmount !== null && Number(btn.dataset.amount) === validAmount;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  }

  if (validAmount === null) {
    if (amountError) {
      amountError.textContent = 'Enter a whole rupee amount between ₹1 and ₹1,00,000.';
      amountError.hidden = false;
    }
    if (chooser) chooser.hidden = true;
    renderUpiAppLinks(null, note);
    if (payLink) {
      payLink.removeAttribute('href');
      payLink.setAttribute('aria-disabled', 'true');
      payLink.setAttribute('aria-expanded', 'false');
      payLink.textContent = 'Pay with UPI app';
    }
    window.clearTimeout(qrTimer);
    if (qrBlock) qrBlock.hidden = true;
    return;
  }

  if (amountError) {
    amountError.textContent = '';
    amountError.hidden = true;
  }

  const upiUri = buildUpiLink({
    upiId: activeConfig.upiId,
    name: activeConfig.name,
    amount: validAmount,
    note
  });

  if (payLink && upiUri) {
    payLink.href = upiUri;
    payLink.setAttribute('aria-disabled', 'false');
    payLink.textContent = `Pay ${formatRupees(validAmount)} with UPI app`;
  }

  renderUpiAppLinks(validAmount, note);

  window.clearTimeout(qrTimer);
  qrTimer = window.setTimeout(() => {
    renderQr(upiUri);
  }, 200);
}

function renderContribute(preserveInput = false) {
  const upiValid = isValidUpiId(activeConfig.upiId);
  const errorBanner = document.getElementById('upi-error-banner');
  const presetsEl = document.getElementById('preset-pills');
  const amountInput = document.getElementById('custom-amount');
  const payerInput = document.getElementById('payer-name');
  const upiDisplay = document.getElementById('upi-id-display');
  const copyUpiBtn = document.getElementById('copy-upi-btn');
  const whatsappShare = document.getElementById('whatsapp-share');

  if (upiDisplay) {
    upiDisplay.textContent = activeConfig.upiId || PLACEHOLDER_UPI_ID;
  }

  const shareMessage = `Help ${activeConfig.name} buy a Sony a6700 mirrorless camera and start shooting live concerts:`;
  if (whatsappShare) {
    whatsappShare.href = `https://wa.me/?text=${encodeURIComponent(`${shareMessage} ${window.location.href}`)}`;
  }

  const defaultAmount = Array.isArray(activeConfig.presetAmounts) && activeConfig.presetAmounts.length > 0
    ? activeConfig.presetAmounts[0]
    : 500;

  if (amountInput && (!preserveInput || !amountInput.value)) {
    amountInput.value = String(defaultAmount);
  }

  if (presetsEl && Array.isArray(activeConfig.presetAmounts)) {
    const frag = document.createDocumentFragment();
    for (const amt of activeConfig.presetAmounts) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-pill';
      btn.textContent = formatRupees(amt);
      btn.dataset.amount = String(amt);
      btn.setAttribute('aria-pressed', String(amt === Number(amountInput ? amountInput.value : defaultAmount)));
      btn.disabled = !upiValid;
      btn.addEventListener('click', () => {
        if (!isValidUpiId(activeConfig.upiId) || !amountInput) return;
        amountInput.value = String(amt);
        updatePaymentControls();
      });
      frag.appendChild(btn);
    }
    presetsEl.replaceChildren(frag);
  }

  if (errorBanner) errorBanner.hidden = upiValid;
  if (amountInput) amountInput.disabled = !upiValid;
  if (payerInput) payerInput.disabled = !upiValid;
  if (copyUpiBtn) copyUpiBtn.disabled = !upiValid;

  updatePaymentControls();
}

function bindContributeEvents() {
  const amountInput = document.getElementById('custom-amount');
  const payerInput = document.getElementById('payer-name');
  const payLink = document.getElementById('pay-link');
  const chooser = document.getElementById('upi-app-chooser');
  const copyUpiBtn = document.getElementById('copy-upi-btn');
  const copyLinkBtn = document.getElementById('copy-link-btn');
  const nativeShareBtn = document.getElementById('native-share-btn');
  const statusLive = document.getElementById('status-live');

  if (payLink && chooser) {
    payLink.addEventListener('click', (event) => {
      event.preventDefault();
      if (payLink.getAttribute('aria-disabled') === 'true') {
        return;
      }
      const nextOpen = chooser.hidden;
      chooser.hidden = !nextOpen;
      payLink.setAttribute('aria-expanded', String(nextOpen));
      if (nextOpen) {
        chooser.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  // If Android intent fallback returned with ?upi_missing=<id>, keep chooser open and show clear notice
  if (chooser && typeof window !== 'undefined' && window.location) {
    try {
      const params = new URLSearchParams(window.location.search);
      const missingId = params.get('upi_missing');
      if (missingId) {
        const missingApp = UPI_APPS.find((a) => a.id === missingId);
        const feedback = document.getElementById('upi-app-feedback');
        chooser.hidden = false;
        if (payLink) payLink.setAttribute('aria-expanded', 'true');
        if (feedback && missingApp) {
          feedback.textContent = `${missingApp.label} was not found on this device. Pick another app below, scan the QR code, or copy the UPI ID.`;
          feedback.hidden = false;
        }
        params.delete('upi_missing');
        const cleanSearch = params.toString();
        const cleanUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${window.location.hash}`;
        window.history.replaceState(null, '', cleanUrl);
      }
    } catch {
      // Ignore URL parsing errors
    }
  }

  if (amountInput) {
    amountInput.addEventListener('input', updatePaymentControls);
  }
  if (payerInput) {
    payerInput.addEventListener('input', updatePaymentControls);
  }

  if (copyUpiBtn) {
    copyUpiBtn.addEventListener('click', async () => {
      if (!isValidUpiId(activeConfig.upiId)) return;
      const ok = await copyText(activeConfig.upiId);
      if (ok) {
        showCopiedFeedback(copyUpiBtn, 'Copy UPI ID', statusLive, 'UPI ID copied to clipboard.');
      }
    });
  }

  if (copyLinkBtn) {
    copyLinkBtn.addEventListener('click', async () => {
      const ok = await copyText(window.location.href);
      if (ok) {
        showCopiedFeedback(copyLinkBtn, 'Copy link', statusLive, 'Page link copied to clipboard.');
      }
    });
  }

  if (nativeShareBtn && typeof navigator.share === 'function') {
    nativeShareBtn.hidden = false;
    nativeShareBtn.addEventListener('click', async () => {
      const shareMessage = `Help ${activeConfig.name} buy a Sony a6700 mirrorless camera and start shooting live concerts:`;
      try {
        await navigator.share({
          title: document.title,
          text: shareMessage,
          url: window.location.href
        });
      } catch {
        // User cancelled or share dismissed
      }
    });
  }

  window.addEventListener('load', () => {
    updatePaymentControls();
  }, { once: true });
}

function renderAll(preserveInput = false) {
  renderHero();
  renderIndustrySupporters();
  renderProgress();
  renderContribute(preserveInput);
  renderTopSupporters();
  renderTrustPoints();
  renderUses();
  renderUpdates();
}

function initMobileStickyBar() {
  const stickyBar = document.getElementById('mobile-sticky-bar');
  const contributeSection = document.getElementById('contribute');
  const stickyBtn = document.getElementById('sticky-contribute-btn');
  if (!stickyBar || !contributeSection) return;

  if (stickyBtn) {
    stickyBtn.addEventListener('click', (event) => {
      event.preventDefault();
      contributeSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          stickyBar.hidden = entry.isIntersecting;
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(contributeSection);
  } else {
    stickyBar.hidden = false;
  }
}

async function fetchAndParseSheet(url) {
  if (typeof url !== 'string' || !url.trim()) return null;
  try {
    const requestUrl = new URL(url.trim(), window.location.href);
    requestUrl.searchParams.set('_', String(Date.now()));
    const response = await fetch(requestUrl.href, { cache: 'no-store' });
    if (!response.ok) return null;
    const text = await response.text();
    return parseSheetCsv(text);
  } catch {
    return null;
  }
}

async function maybeLoadSheetTotals() {
  const primary = typeof config.sheetCsvUrl === 'string' ? config.sheetCsvUrl.trim() : '';
  const fallback = typeof config.sheetCsvFallbackUrl === 'string' ? config.sheetCsvFallbackUrl.trim() : '';
  if (!primary && !fallback) return;

  lastSheetFetchAt = Date.now();
  const parsed = (await fetchAndParseSheet(primary)) || (await fetchAndParseSheet(fallback));
  if (parsed) {
    activeConfig = applySheetDataToConfig(config, parsed);
    renderAll(true);
  }
}

function initSheetAutoRefresh() {
  const url = typeof config.sheetCsvUrl === 'string' ? config.sheetCsvUrl.trim() : '';
  if (!url) return;

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastSheetFetchAt > 15000) {
      maybeLoadSheetTotals();
    }
  });

  window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      maybeLoadSheetTotals();
    }
  }, 30000);
}

function initApp() {
  activeConfig = { ...config };
  initThemeToggle();
  bindContributeEvents();
  renderAll(false);
  initMobileStickyBar();
  maybeLoadSheetTotals();
  initSheetAutoRefresh();
}

if (typeof document !== 'undefined' && document.getElementById('hero-title')) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp, { once: true });
  } else {
    initApp();
  }
}
