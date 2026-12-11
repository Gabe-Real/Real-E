// /convert categories that aren't simple "multiply by a number" units:
// fuel economy, currency, colours, number bases and Minecraft.

// ─── Fuel economy ───────────────────────────────────────────────────────────────
// mpg and L/100km go in opposite directions (more mpg = better, more L/100km = worse),
// so everything goes through litres per 100 km instead of a single factor.
const L_PER_US_GALLON = 3.785411784;
const L_PER_UK_GALLON = 4.54609;
const KM_PER_MILE = 1.609344;

const FUEL_UNITS = [
    { key: 'l100km', name: 'litres per 100 km', symbol: 'L/100km', aliases: ['l/100km', 'l/100 km', 'litres per 100km'] },
    { key: 'kml', name: 'kilometres per litre', symbol: 'km/L', aliases: ['km/l', 'kmpl'] },
    { key: 'mpg', name: 'miles per gallon (US)', symbol: 'mpg (US)', aliases: ['us mpg', 'mpg us'] },
    { key: 'mpguk', name: 'miles per gallon (UK)', symbol: 'mpg (UK)', aliases: ['uk mpg', 'mpg uk', 'imperial mpg'] },
];

const toL100 = {
    l100km: v => v,
    kml: v => 100 / v,
    mpg: v => (100 * L_PER_US_GALLON) / (v * KM_PER_MILE),
    mpguk: v => (100 * L_PER_UK_GALLON) / (v * KM_PER_MILE),
};
// Each of these is its own inverse when going back from L/100km.
const fromL100 = { l100km: v => v, kml: toL100.kml, mpg: toL100.mpg, mpguk: toL100.mpguk };

function convertFuel(amount, from, to) {
    if (amount <= 0) throw new UserError('Fuel economy has to be more than 0');
    return fromL100[to.key](toL100[from.key](amount));
}

// ─── Currency (Frankfurter, the European Central Bank's daily rates) ───────────────────
const FRANKFURTER = 'https://api.frankfurter.dev/v1';
const HOUR = 60 * 60 * 1000;

// Used for autocomplete until (or if) the live list loads.
const FALLBACK_CURRENCIES = {
    AUD: 'Australian Dollar', BRL: 'Brazilian Real', CAD: 'Canadian Dollar', CHF: 'Swiss Franc',
    CNY: 'Chinese Renminbi Yuan', CZK: 'Czech Koruna', DKK: 'Danish Krone', EUR: 'Euro',
    GBP: 'British Pound', HKD: 'Hong Kong Dollar', HUF: 'Hungarian Forint', IDR: 'Indonesian Rupiah',
    ILS: 'Israeli New Sheqel', INR: 'Indian Rupee', ISK: 'Icelandic Króna', JPY: 'Japanese Yen',
    KRW: 'South Korean Won', MXN: 'Mexican Peso', MYR: 'Malaysian Ringgit', NOK: 'Norwegian Krone',
    NZD: 'New Zealand Dollar', PHP: 'Philippine Peso', PLN: 'Polish Złoty', RON: 'Romanian Leu',
    SEK: 'Swedish Krona', SGD: 'Singapore Dollar', THB: 'Thai Baht', TRY: 'Turkish Lira',
    USD: 'United States Dollar', ZAR: 'South African Rand',
};
const CURRENCY_ALIASES = {
    '£': 'GBP', 'pound': 'GBP', 'pounds': 'GBP', 'sterling': 'GBP', 'quid': 'GBP',
    '$': 'USD', 'dollar': 'USD', 'dollars': 'USD', 'buck': 'USD', 'bucks': 'USD',
    '€': 'EUR', 'euro': 'EUR', 'euros': 'EUR', '¥': 'JPY', 'yen': 'JPY', '₹': 'INR', 'rupee': 'INR',
};

let currencyList = { at: 0, data: FALLBACK_CURRENCIES };
const rateCache = new Map(); // base → { at, date, rates }

async function getJson(url) {
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return res.json();
}

/** All currencies Frankfurter supports, refreshed once a day. Never throws. */
async function currencies() {
    if (Date.now() - currencyList.at < 24 * HOUR) return currencyList.data;
    try {
        const data = await getJson(`${FRANKFURTER}/currencies`);
        if (data && typeof data === 'object' && Object.keys(data).length) currencyList = { at: Date.now(), data };
        else currencyList.at = Date.now() - 23 * HOUR; // try again in an hour
    } catch {
        currencyList.at = Date.now() - 23 * HOUR;
    }
    return currencyList.data;
}

function currencyUnits(list = currencyList.data) {
    const units = Object.entries(list).map(([code, name]) => ({
        key: code, name: `${name} (${code})`, symbol: code, aliases: [code.toLowerCase(), name.toLowerCase()],
    }));
    for (const [alias, code] of Object.entries(CURRENCY_ALIASES)) {
        units.find(x => x.key === code)?.aliases.push(alias);
    }
    return units;
}

/** Rates from one currency, cached for an hour. */
async function ratesFrom(base) {
    const cached = rateCache.get(base);
    if (cached && Date.now() - cached.at < HOUR) return cached;
    let data;
    try {
        data = await getJson(`${FRANKFURTER}/latest?base=${encodeURIComponent(base)}`);
    } catch {
        if (cached) return cached; // old rates are better than nothing
        throw new UserError('Couldn\'t get exchange rates right now. Try again in a minute');
    }
    const entry = { at: Date.now(), date: data.date, rates: data.rates ?? {} };
    rateCache.set(base, entry);
    return entry;
}

async function convertCurrency(amount, from, to) {
    if (from.key === to.key) return { value: amount, note: null };
    const { rates, date } = await ratesFrom(from.key);
    const rate = rates[to.key];
    if (!rate) throw new UserError(`There's no rate from ${from.key} to ${to.key} right now`);
    return {
        value: amount * rate,
        note: `1 ${from.key} = ${formatPlain(rate, 6)} ${to.key} · European Central Bank rate from ${date}`,
    };
}

// ─── Colours ─────────────────────────────────────────────────────────────────────
const COLOUR_UNITS = [
    { key: 'hex', name: 'hex', symbol: 'HEX', aliases: ['#', 'hexadecimal', 'html'] },
    { key: 'rgb', name: 'RGB', symbol: 'RGB', aliases: ['rgba'] },
    { key: 'hsl', name: 'HSL', symbol: 'HSL', aliases: ['hsla'] },
    { key: 'cmyk', name: 'CMYK', symbol: 'CMYK', aliases: ['print'] },
];

const numbers = (s) => (s.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Reads a colour written in the given format. Returns { r, g, b } with 0-255 values. */
function parseColour(input, format) {
    const s = input.trim().toLowerCase();
    if (format === 'hex') {
        const m = s.replace(/^0x/, '').match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/);
        if (!m) throw new UserError('That isn\'t a hex colour. Try `#ff8800` or `f80`');
        const h = m[1].length === 3 ? m[1].split('').map(c => c + c).join('') : m[1];
        return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
    }
    const n = numbers(s);
    if (format === 'rgb') {
        if (n.length < 3 || n.slice(0, 3).some(v => v < 0 || v > 255)) throw new UserError('RGB needs three numbers from 0 to 255, like `255, 136, 0`');
        return { r: Math.round(n[0]), g: Math.round(n[1]), b: Math.round(n[2]) };
    }
    if (format === 'hsl') {
        if (n.length < 3 || n[1] < 0 || n[1] > 100 || n[2] < 0 || n[2] > 100) throw new UserError('HSL needs hue (0-360), saturation and lightness (0-100), like `32, 100, 50`');
        return hslToRgb(((n[0] % 360) + 360) % 360, n[1], n[2]);
    }
    if (format === 'cmyk') {
        if (n.length < 4 || n.slice(0, 4).some(v => v < 0 || v > 100)) throw new UserError('CMYK needs four numbers from 0 to 100, like `0, 47, 100, 0`');
        const [c, m, y, k] = n.map(v => v / 100);
        return {
            r: Math.round(255 * (1 - c) * (1 - k)),
            g: Math.round(255 * (1 - m) * (1 - k)),
            b: Math.round(255 * (1 - y) * (1 - k)),
        };
    }
    throw new UserError('Unknown colour format');
}

/** Guesses the format when someone types something that's clearly one kind (e.g. "#fff" or "rgb(...)"). */
function detectColourFormat(input) {
    const s = input.trim().toLowerCase();
    if (/^(#|0x)/.test(s) || /^[0-9a-f]{6}$/.test(s) || (/^[0-9a-f]{3}$/.test(s) && /[a-f]/.test(s))) return 'hex';
    for (const f of ['rgb', 'hsl', 'cmyk']) if (s.startsWith(f)) return f;
    return null;
}

function hslToRgb(h, s, l) {
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return { r: Math.round(f(0) * 255), g: Math.round(f(8) * 255), b: Math.round(f(4) * 255) };
}

function rgbToHsl({ r, g, b }) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h *= 60;
    }
    return { h: Math.round(h) % 360, s: Math.round(s * 100), l: Math.round(l * 100) };
}

function rgbToCmyk({ r, g, b }) {
    const k = 1 - Math.max(r, g, b) / 255;
    if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
    const c = (1 - r / 255 - k) / (1 - k);
    const m = (1 - g / 255 - k) / (1 - k);
    const y = (1 - b / 255 - k) / (1 - k);
    return { c: Math.round(c * 100), m: Math.round(m * 100), y: Math.round(y * 100), k: Math.round(k * 100) };
}

const hex = ({ r, g, b }) => `#${[r, g, b].map(v => clamp(v, 0, 255).toString(16).padStart(2, '0')).join('')}`;

function colourAs(rgb, format) {
    if (format === 'hex') return hex(rgb);
    if (format === 'rgb') return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
    if (format === 'hsl') { const { h, s, l } = rgbToHsl(rgb); return `hsl(${h}, ${s}%, ${l}%)`; }
    const { c, m, y, k } = rgbToCmyk(rgb);
    return `cmyk(${c}%, ${m}%, ${y}%, ${k}%)`;
}

/** A small square of the colour as a PNG, for the reply. */
function colourSwatch(rgb) {
    const { createCanvas } = require('@napi-rs/canvas');
    const canvas = createCanvas(160, 160);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = hex(rgb);
    ctx.fillRect(0, 0, 160, 160);
    return canvas.toBuffer('image/png');
}

// ─── Number bases ──────────────────────────────────────────────────────────────────
const BASE_UNITS = [
    { key: '2', name: 'binary', symbol: '(binary)', radix: 2, prefix: '0b', aliases: ['bin', 'base 2', 'base2'] },
    { key: '8', name: 'octal', symbol: '(octal)', radix: 8, prefix: '0o', aliases: ['oct', 'base 8', 'base8'] },
    { key: '10', name: 'decimal', symbol: '(decimal)', radix: 10, prefix: '', aliases: ['dec', 'base 10', 'base10', 'denary'] },
    { key: '16', name: 'hexadecimal', symbol: '(hex)', radix: 16, prefix: '0x', aliases: ['hex', 'base 16', 'base16'] },
    { key: '36', name: 'base 36', symbol: '(base 36)', radix: 36, prefix: '', aliases: ['base36', 'b36'] },
];
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

/** Whole numbers of any size (BigInt), so long binary or hex strings don't lose precision. */
function convertBase(input, from, to) {
    let s = input.trim().toLowerCase().replace(/[\s_,]/g, '');
    const negative = s.startsWith('-');
    if (negative) s = s.slice(1);
    if (from.prefix && s.startsWith(from.prefix)) s = s.slice(2);
    if (!s) throw new UserError('Give a number to convert');
    if (s.includes('.')) throw new UserError('Number bases only work with whole numbers');

    let value = 0n;
    const radix = BigInt(from.radix);
    for (const ch of s) {
        const d = DIGITS.indexOf(ch);
        if (d < 0 || d >= from.radix) {
            const allowed = from.radix <= 10 ? `0 to ${from.radix - 1}` : `0 to 9 and a to ${DIGITS[from.radix - 1]}`;
            throw new UserError(`\`${ch}\` isn't a ${from.name} digit. ${from.name[0].toUpperCase() + from.name.slice(1)} only uses ${allowed}`);
        }
        value = value * radix + BigInt(d);
    }
    const out = value.toString(to.radix);
    const grouped = to.radix === 2 ? out.padStart(Math.ceil(out.length / 4) * 4, '0').replace(/(.{4})(?=.)/g, '$1 ') : out;
    return {
        result: `${negative && value !== 0n ? '-' : ''}${to.radix === 16 ? grouped.toUpperCase() : grouped}`,
        input: `${negative ? '-' : ''}${from.radix === 16 ? s.toUpperCase() : s}`,
        decimal: (negative ? -value : value).toLocaleString('en-GB'),
    };
}

// ─── Minecraft ─────────────────────────────────────────────────────────────────────
const MC_UNITS = [
    { key: 'items', name: 'items', symbol: 'items', group: 'items', stacks: 0, aliases: ['item'] },
    { key: 'stacks', name: 'stacks', symbol: 'stacks', group: 'items', stacks: 1, aliases: ['stack'] },
    { key: 'chests', name: 'chests', symbol: 'chests', group: 'items', stacks: 27, aliases: ['chest', 'single chest', 'barrel'] },
    { key: 'shulkers', name: 'shulker boxes', symbol: 'shulker boxes', group: 'items', stacks: 27, aliases: ['shulker', 'shulker box', 'shulkers'] },
    { key: 'doublechests', name: 'double chests', symbol: 'double chests', group: 'items', stacks: 54, aliases: ['double chest', 'dc', 'large chest'] },
    { key: 'overworld', name: 'Overworld coordinates', symbol: '(Overworld)', group: 'coords', aliases: ['ow', 'overworld coords'] },
    { key: 'nether', name: 'Nether coordinates', symbol: '(Nether)', group: 'coords', aliases: ['nether coords', 'hell'] },
];

function convertMinecraft(input, from, to, stackSize = 64) {
    if (from.group !== to.group) {
        throw new UserError('Items and coordinates can\'t be converted into each other. Pick two item units, or Overworld and Nether');
    }

    if (from.group === 'coords') {
        const n = numbers(input);
        if (n.length !== 1 && n.length !== 2 && n.length !== 3) throw new UserError('Give coordinates like `800 -1200` (X Z), `800 64 -1200` (X Y Z), or one number');
        const factor = from.key === to.key ? 1 : from.key === 'overworld' ? 1 / 8 : 8;
        // Y (height) doesn't change between dimensions.
        const scaled = n.length === 3 ? [n[0] * factor, n[1], n[2] * factor] : n.map(v => v * factor);
        // Block coordinates: plain numbers (no thousands commas), at most 2 decimal places.
        const show = (vals) => vals.map(v => String(Math.round(v * 100) / 100)).join(' ');
        const labels = n.length === 3 ? 'X Y Z' : n.length === 2 ? 'X Z' : '';
        return {
            result: show(scaled),
            input: show(n),
            note: `${labels ? `${labels} · ` : ''}${from.key === to.key ? 'Same dimension' : from.key === 'overworld' ? 'Overworld ÷ 8 = Nether' : 'Nether × 8 = Overworld'}${n.length === 3 ? ' · Y stays the same' : ''}`,
        };
    }

    const amount = Number(input.replace(/[,_\s]/g, ''));
    if (!Number.isFinite(amount) || amount < 0) throw new UserError('Give a number of items, like `5000`');
    const perUnit = (u) => (u.stacks === 0 ? 1 : u.stacks * stackSize);
    const items = amount * perUnit(from);
    const value = items / perUnit(to);

    // "3 stacks + 12" style breakdown, the way you'd actually fill chests.
    const whole = Math.round(items);
    const parts = [];
    const add = (count, label) => { if (count) parts.push(`${count.toLocaleString('en-GB')} ${label}`); };
    if (stackSize > 1) {
        const dc = Math.floor(whole / (54 * stackSize));
        const rest = whole - dc * 54 * stackSize;
        const st = Math.floor(rest / stackSize);
        add(dc, dc === 1 ? 'double chest' : 'double chests');
        add(st, st === 1 ? 'stack' : 'stacks');
        add(rest - st * stackSize, rest - st * stackSize === 1 ? 'item' : 'items');
    }
    return {
        value,
        note: `${stackSize} per stack${parts.length > 1 ? ` · ${whole.toLocaleString('en-GB')} items = ${parts.join(' + ')}` : ''}`,
    };
}

// ─── Shared ──────────────────────────────────────────────────────────────────────
/** A mistake the user can fix (bad input); its message is shown to them as-is. */
class UserError extends Error {}

/**
 * Rounds to at most `sig` significant figures and drops trailing zeros:
 * 1.5707963 → "1.5708", 2999.9999 → "3,000", 0.000012345678 → "0.0000123457".
 * Very big or very small numbers use powers of ten instead.
 */
function formatPlain(n, sig = 6) {
    if (!Number.isFinite(n)) return String(n);
    if (n === 0) return '0';
    const abs = Math.abs(n);
    if (abs >= 1e15 || abs < 1e-6) {
        const [m, e] = n.toExponential(sig - 1).split('e');
        const exp = Number(e);
        const sup = String(exp).replace(/-/g, '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
        return `${String(Number(m))} × 10${sup}`;
    }
    const rounded = Number(n.toPrecision(sig));
    return rounded.toLocaleString('en-GB', { maximumFractionDigits: 20, maximumSignificantDigits: sig });
}

module.exports = {
    UserError, formatPlain,
    FUEL_UNITS, convertFuel,
    currencies, currencyUnits, convertCurrency, FALLBACK_CURRENCIES,
    COLOUR_UNITS, parseColour, detectColourFormat, colourAs, colourSwatch, hex,
    BASE_UNITS, convertBase,
    MC_UNITS, convertMinecraft,
};
