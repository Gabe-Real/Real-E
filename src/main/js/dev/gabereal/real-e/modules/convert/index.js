// The engine behind /convert: which categories exist, finding units from what people type,
// and turning a conversion into the text the command shows.
const { CATEGORIES: UNIT_CATEGORIES, convertUnits } = require('./units');
const special = require('./special');

const { UserError, formatPlain } = special;

// Order here is the order the subcommands appear in Discord.
const CATEGORIES = {
    ...Object.fromEntries(Object.entries(UNIT_CATEGORIES).map(([key, c]) => [key, { ...c, kind: 'units', getUnits: () => c.units }])),
    fuel: { emoji: '⛽', title: 'Fuel economy', kind: 'fuel', getUnits: () => special.FUEL_UNITS },
    currency: { emoji: '💱', title: 'Currency', kind: 'currency', getUnits: () => special.currencyUnits() },
    colour: { emoji: '🎨', title: 'Colour', kind: 'colour', getUnits: () => special.COLOUR_UNITS },
    base: { emoji: '🔢', title: 'Number base', kind: 'base', getUnits: () => special.BASE_UNITS },
    minecraft: { emoji: '⛏️', title: 'Minecraft', kind: 'minecraft', getUnits: () => special.MC_UNITS },
};

// Short descriptions for the subcommands.
const DESCRIPTIONS = {
    length: 'Metres, feet, miles, inches, light years...',
    mass: 'Kilograms, pounds, stone, ounces...',
    temperature: 'Celsius, Fahrenheit, kelvin',
    volume: 'Litres, gallons, pints, cups...',
    speed: 'km/h, mph, m/s, knots',
    area: 'Square metres, acres, hectares...',
    time: 'Seconds, hours, days, years...',
    data: 'Bytes, KB, MB, GiB, bits...',
    angle: 'Degrees, radians, gradians, turns',
    energy: 'Joules, calories, kWh, BTU...',
    pressure: 'PSI, bar, atmospheres, pascals...',
    power: 'Watts, kilowatts, horsepower...',
    frequency: 'Hertz, MHz, GHz, rpm',
    fuel: 'mpg (US/UK), L/100km, km/L',
    currency: 'Live exchange rates (GBP, USD, EUR...)',
    colour: 'Hex, RGB, HSL, CMYK',
    base: 'Binary, octal, decimal, hex, base 36',
    minecraft: 'Overworld ↔ Nether coords, items ↔ stacks ↔ shulkers',
};

// Categories whose amount is text (a colour, a long number, coordinates) instead of a number.
const TEXT_AMOUNT = new Set(['colour', 'base', 'minecraft']);

const norm = (s) => String(s).trim().toLowerCase().replace(/\s+/g, ' ');

/** Finds a unit from what someone picked or typed: its key, symbol, name or any alias. */
function resolveUnit(category, input) {
    if (!input) return null;
    const units = CATEGORIES[category].getUnits();
    const raw = String(input).trim();
    // Case matters first, so "Mb" (megabits) and "MB" (megabytes) stay different.
    const exact = units.find(u => u.key === raw) ?? units.find(u => u.symbol === raw);
    if (exact) return exact;
    const q = norm(raw);
    return units.find(u => norm(u.key) === q)
        ?? units.find(u => norm(u.symbol) === q)
        ?? units.find(u => norm(u.name) === q)
        ?? units.find(u => u.aliases.some(a => norm(a) === q))
        ?? null;
}

/** Up to 25 choices for the from/to boxes, best matches first. */
function unitChoices(category, query) {
    if (category === 'currency') special.currencies().catch(() => {}); // refresh the list in the background
    const units = CATEGORIES[category]?.getUnits() ?? [];
    const q = norm(query ?? '');
    const score = (u) => {
        if (!q) return 1;
        const fields = [u.key, u.symbol, u.name, ...u.aliases].map(norm);
        if (fields.some(f => f === q)) return 4;
        if (fields.some(f => f.startsWith(q))) return 3;
        if (fields.some(f => f.includes(q))) return 2;
        return 0;
    };
    return units
        .map((u, i) => ({ u, s: score(u), i }))
        .filter(x => x.s > 0)
        .sort((a, b) => b.s - a.s || a.i - b.i)
        .slice(0, 25)
        .map(({ u }) => ({ name: `${u.name}${u.symbol && norm(u.symbol) !== norm(u.name) ? ` (${u.symbol})` : ''}`.slice(0, 100), value: u.key }));
}

/** The number in front of a unit: "90°" for degrees, "12 km" for everything else. */
const withSymbol = (value, unit) => (/^[°′″]$/.test(unit.symbol) ? `${value}${unit.symbol}` : `${value} ${unit.symbol}`);

/**
 * Runs one conversion.
 * @returns {Promise<{ title, sub, result, note?, rgb?, all?, swapAmount }>}
 */
async function convert(category, amountInput, fromInput, toInput, { stackSize = 64 } = {}) {
    const cat = CATEGORIES[category];
    if (category === 'currency') await special.currencies();
    const from = resolveUnit(category, fromInput);
    const to = resolveUnit(category, toInput);
    const unknown = !from ? fromInput : !to ? toInput : null;
    if (unknown != null) {
        throw new UserError(`\`${String(unknown).slice(0, 40)}\` isn't a ${cat.title.toLowerCase()} unit. Pick one from the list as you type`);
    }

    const title = `${cat.emoji} ${cat.title} conversion`;
    const amountText = (n) => n.toLocaleString('en-GB', { maximumFractionDigits: 10 });

    if (cat.kind === 'colour') {
        const format = fromInput ? from.key : special.detectColourFormat(amountInput);
        const rgb = special.parseColour(amountInput, format);
        const result = special.colourAs(rgb, to.key);
        return {
            title,
            sub: `${special.colourAs(rgb, from.key)} → ${to.name}`,
            result,
            rgb,
            all: special.COLOUR_UNITS.map(u => `**${u.symbol}:** \`${special.colourAs(rgb, u.key)}\``).join('\n'),
            swapAmount: result,
        };
    }

    if (cat.kind === 'base') {
        const { result, input, decimal } = special.convertBase(amountInput, from, to);
        return {
            title,
            sub: `${input} ${from.name} → ${to.name}`,
            result,
            note: from.radix !== 10 && to.radix !== 10 ? `${decimal} in decimal` : null,
            swapAmount: result.replace(/\s/g, ''),
        };
    }

    if (cat.kind === 'minecraft') {
        const out = special.convertMinecraft(amountInput, from, to, stackSize);
        if (from.group === 'coords') {
            return { title, sub: `${out.input} ${from.name} → ${to.name}`, result: `${out.result} ${to.symbol}`, note: out.note, swapAmount: out.result };
        }
        const amount = Number(amountInput.replace(/[,_\s]/g, ''));
        return {
            title,
            sub: `${amountText(amount)} ${from.name} → ${to.name}`,
            result: withSymbol(formatPlain(out.value), to),
            note: out.note,
            swapAmount: amountInput,
        };
    }

    // Everything else takes a normal number.
    const amount = Number(amountInput);
    if (!Number.isFinite(amount)) throw new UserError('Give a number to convert');
    if (cat.kind === 'currency' && amount < 0) throw new UserError('Give an amount of money that isn\'t negative');
    let value;
    let note = null;
    if (cat.kind === 'fuel') value = special.convertFuel(amount, from, to);
    else if (cat.kind === 'currency') ({ value, note } = await special.convertCurrency(amount, from, to));
    else value = convertUnits(amount, from, to);

    if (category === 'temperature' && convertUnits(amount, from, resolveUnit('temperature', 'k')) < -1e-9) {
        throw new UserError('That\'s colder than absolute zero (-273.15 °C), which isn\'t possible');
    }

    const result = cat.kind === 'currency'
        ? `${value.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: value < 1 ? 6 : 2 })} ${to.key}`
        : withSymbol(formatPlain(value), to);

    return { title, sub: `${amountText(amount)} ${from.name} → ${to.name}`, result, note, swapAmount: String(amountInput) };
}

module.exports = { CATEGORIES, DESCRIPTIONS, TEXT_AMOUNT, resolveUnit, unitChoices, convert, UserError };
