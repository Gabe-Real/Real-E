// Every /convert category made of normal units. The maths is done by mathjs; this file only says
// which units each category offers and what people might type for them.
// Each unit: key (stored in the option), name (plural, for "90 degrees → radians"), symbol (shown
// after the result), math (the mathjs unit name) and aliases (other things people type).
const { create, all } = require('mathjs');

const math = create(all);

// Units mathjs doesn't have built in, defined from ones it does.
math.createUnit({
    knot: '1852 m/hour',
    nauticalmile: '1852 m',
    lightyear: '9460730472580800 m',
    astronomicalunit: '149597870700 m',
    kcal: '4184 J',
    calorie: '4.184 J',
    inHg: '3386.389 Pa',
    rpm: '0.0166666666666666667 Hz',
    ukgallon: '4.54609 L',
    ukpint: '0.56826125 L',
    ukfloz: '28.4130625 mL',
    ustsp: '4.92892159375 mL',
    ustbsp: '14.78676478125 mL',
    carat: '0.2 g',
}, { override: false });

const u = (key, name, symbol, mathUnit, aliases = []) => ({ key, name, symbol, math: mathUnit, aliases });

const CATEGORIES = {
    length: {
        emoji: '📏', title: 'Length', units: [
            u('mm', 'millimetres', 'mm', 'mm', ['millimeter', 'millimetre']),
            u('cm', 'centimetres', 'cm', 'cm', ['centimeter', 'centimetre']),
            u('m', 'metres', 'm', 'm', ['meter', 'metre']),
            u('km', 'kilometres', 'km', 'km', ['kilometer', 'kilometre', 'kms']),
            u('in', 'inches', 'in', 'inch', ['inch', '"']),
            u('ft', 'feet', 'ft', 'ft', ['foot', "'"]),
            u('yd', 'yards', 'yd', 'yd', ['yard']),
            u('mi', 'miles', 'mi', 'mi', ['mile']),
            u('nmi', 'nautical miles', 'nmi', 'nauticalmile', ['nautical mile', 'nm']),
            u('um', 'micrometres', 'µm', 'um', ['micron', 'micrometer', 'µm']),
            u('nm', 'nanometres', 'nm', 'nm', ['nanometer']),
            u('au', 'astronomical units', 'AU', 'astronomicalunit', ['astronomical unit']),
            u('ly', 'light years', 'ly', 'lightyear', ['light year', 'lightyear']),
        ],
    },
    mass: {
        emoji: '⚖️', title: 'Mass', units: [
            u('mg', 'milligrams', 'mg', 'mg', ['milligram']),
            u('g', 'grams', 'g', 'g', ['gram', 'gramme']),
            u('kg', 'kilograms', 'kg', 'kg', ['kilogram', 'kilo', 'kilos']),
            u('t', 'tonnes', 't', 'tonne', ['tonne', 'metric ton']),
            u('oz', 'ounces', 'oz', 'oz', ['ounce']),
            u('lb', 'pounds', 'lb', 'lb', ['pound', 'lbs']),
            u('st', 'stone', 'st', 'stone', ['stone', 'stones']),
            u('ton', 'US tons', 'US ton', 'ton', ['short ton', 'us ton']),
            u('ct', 'carats', 'ct', 'carat', ['carat']),
        ],
    },
    temperature: {
        emoji: '🌡️', title: 'Temperature', units: [
            u('c', 'degrees Celsius', '°C', 'degC', ['celsius', 'centigrade', '°c', 'degc']),
            u('f', 'degrees Fahrenheit', '°F', 'degF', ['fahrenheit', '°f', 'degf']),
            u('k', 'kelvin', 'K', 'K', ['kelvin']),
            u('r', 'degrees Rankine', '°R', 'degR', ['rankine']),
        ],
    },
    volume: {
        emoji: '🧪', title: 'Volume', units: [
            u('ml', 'millilitres', 'ml', 'mL', ['milliliter', 'millilitre', 'cc']),
            u('cl', 'centilitres', 'cl', 'cL', ['centiliter', 'centilitre']),
            u('l', 'litres', 'L', 'L', ['liter', 'litre', 'ltr']),
            u('m3', 'cubic metres', 'm³', 'm^3', ['cubic meter', 'cubic metre']),
            u('tsp', 'teaspoons (US)', 'tsp', 'ustsp', ['teaspoon']),
            u('tbsp', 'tablespoons (US)', 'tbsp', 'ustbsp', ['tablespoon']),
            u('cup', 'cups (US)', 'cups', 'cup', ['cups']),
            u('floz', 'US fluid ounces', 'US fl oz', 'floz', ['fluid ounce', 'fl oz', 'us fl oz']),
            u('ukfloz', 'UK fluid ounces', 'UK fl oz', 'ukfloz', ['uk fluid ounce', 'uk fl oz', 'imperial fl oz']),
            u('pt', 'US pints', 'US pt', 'pint', ['pint', 'us pint']),
            u('ukpt', 'UK pints', 'UK pt', 'ukpint', ['uk pint', 'imperial pint']),
            u('qt', 'US quarts', 'qt', 'quart', ['quart']),
            u('gal', 'US gallons', 'US gal', 'gallon', ['gallon', 'us gallon']),
            u('ukgal', 'UK gallons', 'UK gal', 'ukgallon', ['uk gallon', 'imperial gallon']),
            u('ft3', 'cubic feet', 'ft³', 'cuft', ['cubic foot', 'cubic feet', 'cu ft']),
            u('in3', 'cubic inches', 'in³', 'cuin', ['cubic inch', 'cu in']),
        ],
    },
    speed: {
        emoji: '🏎️', title: 'Speed', units: [
            u('ms', 'metres per second', 'm/s', 'm/s', ['m/s', 'meters per second']),
            u('kmh', 'kilometres per hour', 'km/h', 'km/hour', ['km/h', 'kph', 'kilometers per hour']),
            u('mph', 'miles per hour', 'mph', 'mi/hour', ['miles per hour']),
            u('fts', 'feet per second', 'ft/s', 'ft/s', ['ft/s', 'fps']),
            u('kn', 'knots', 'kn', 'knot', ['knot', 'kt', 'kts']),
        ],
    },
    area: {
        emoji: '🗺️', title: 'Area', units: [
            u('mm2', 'square millimetres', 'mm²', 'mm^2', ['square millimeter', 'sq mm']),
            u('cm2', 'square centimetres', 'cm²', 'cm^2', ['square centimeter', 'sq cm']),
            u('m2', 'square metres', 'm²', 'm^2', ['square meter', 'sq m', 'sqm']),
            u('km2', 'square kilometres', 'km²', 'km^2', ['square kilometer', 'sq km']),
            u('ha', 'hectares', 'ha', 'hectare', ['hectare']),
            u('in2', 'square inches', 'in²', 'sqin', ['square inch', 'sq in']),
            u('ft2', 'square feet', 'ft²', 'sqft', ['square foot', 'square feet', 'sq ft', 'sqft']),
            u('yd2', 'square yards', 'yd²', 'sqyd', ['square yard', 'sq yd']),
            u('ac', 'acres', 'ac', 'acre', ['acre']),
            u('mi2', 'square miles', 'mi²', 'sqmi', ['square mile', 'sq mi']),
        ],
    },
    time: {
        emoji: '⏱️', title: 'Time', units: [
            u('ns', 'nanoseconds', 'ns', 'ns', ['nanosecond']),
            u('us', 'microseconds', 'µs', 'us', ['microsecond', 'µs']),
            u('msec', 'milliseconds', 'ms', 'ms', ['millisecond', 'ms']),
            u('s', 'seconds', 's', 's', ['second', 'sec', 'secs']),
            u('min', 'minutes', 'min', 'minute', ['minute', 'mins']),
            u('h', 'hours', 'h', 'hour', ['hour', 'hr', 'hrs']),
            u('d', 'days', 'days', 'day', ['day']),
            u('wk', 'weeks', 'weeks', 'week', ['week']),
            u('mo', 'months (average)', 'months', 'month', ['month']),
            u('yr', 'years (average)', 'years', 'year', ['year', 'y']),
            u('dec', 'decades', 'decades', 'decade', ['decade']),
            u('cent', 'centuries', 'centuries', 'century', ['century']),
        ],
    },
    data: {
        emoji: '💾', title: 'Data', units: [
            u('bit', 'bits', 'bits', 'b', ['b', 'bits']),
            u('B', 'bytes', 'B', 'B', ['byte', 'bytes']),
            u('kbit', 'kilobits', 'kb', 'kb', ['kilobit']),
            u('KB', 'kilobytes', 'KB', 'kB', ['kilobyte']),
            u('KiB', 'kibibytes', 'KiB', 'KiB', ['kibibyte']),
            u('Mbit', 'megabits', 'Mb', 'Mb', ['mbit', 'megabit']),
            u('MB', 'megabytes', 'MB', 'MB', ['megabyte']),
            u('MiB', 'mebibytes', 'MiB', 'MiB', ['mebibyte']),
            u('Gbit', 'gigabits', 'Gb', 'Gb', ['gbit', 'gigabit']),
            u('GB', 'gigabytes', 'GB', 'GB', ['gigabyte', 'gigs']),
            u('GiB', 'gibibytes', 'GiB', 'GiB', ['gibibyte']),
            u('TB', 'terabytes', 'TB', 'TB', ['terabyte']),
            u('TiB', 'tebibytes', 'TiB', 'TiB', ['tebibyte']),
            u('PB', 'petabytes', 'PB', 'PB', ['petabyte']),
        ],
    },
    angle: {
        emoji: '📐', title: 'Angle', units: [
            u('deg', 'degrees', '°', 'deg', ['degree', '°']),
            u('rad', 'radians', 'rad', 'rad', ['radian']),
            u('grad', 'gradians', 'grad', 'grad', ['gradian', 'gon']),
            u('arcmin', 'arcminutes', '′', 'arcmin', ['arcminute', 'minute of arc']),
            u('arcsec', 'arcseconds', '″', 'arcsec', ['arcsecond', 'second of arc']),
            u('turn', 'turns', 'turns', 'cycle', ['revolution', 'rev', 'cycle']),
        ],
    },
    energy: {
        emoji: '⚡', title: 'Energy', units: [
            u('J', 'joules', 'J', 'J', ['joule']),
            u('kJ', 'kilojoules', 'kJ', 'kJ', ['kilojoule']),
            u('MJ', 'megajoules', 'MJ', 'MJ', ['megajoule']),
            u('cal', 'calories', 'cal', 'calorie', ['calorie', 'small calorie']),
            u('kcal', 'kilocalories (food Calories)', 'kcal', 'kcal', ['kilocalorie', 'food calorie', 'Calorie']),
            u('Wh', 'watt-hours', 'Wh', 'Wh', ['watt hour']),
            u('kWh', 'kilowatt-hours', 'kWh', 'kWh', ['kilowatt hour', 'unit of electricity']),
            u('BTU', 'British thermal units', 'BTU', 'BTU', ['btu']),
            u('eV', 'electronvolts', 'eV', 'eV', ['electronvolt', 'electron volt']),
        ],
    },
    pressure: {
        emoji: '🎈', title: 'Pressure', units: [
            u('Pa', 'pascals', 'Pa', 'Pa', ['pascal']),
            u('kPa', 'kilopascals', 'kPa', 'kPa', ['kilopascal']),
            u('MPa', 'megapascals', 'MPa', 'MPa', ['megapascal']),
            u('bar', 'bar', 'bar', 'bar', ['bars']),
            u('mbar', 'millibar', 'mbar', 'mbar', ['millibar', 'hpa', 'hectopascal']),
            u('atm', 'atmospheres', 'atm', 'atm', ['atmosphere']),
            u('psi', 'pounds per square inch', 'psi', 'psi', ['pound per square inch']),
            u('mmHg', 'millimetres of mercury', 'mmHg', 'mmHg', ['mmhg']),
            u('inHg', 'inches of mercury', 'inHg', 'inHg', ['inhg']),
            u('torr', 'torr', 'Torr', 'torr', []),
        ],
    },
    power: {
        emoji: '🔌', title: 'Power', units: [
            u('W', 'watts', 'W', 'W', ['watt']),
            u('kW', 'kilowatts', 'kW', 'kW', ['kilowatt']),
            u('MW', 'megawatts', 'MW', 'MW', ['megawatt']),
            u('hp', 'horsepower', 'hp', 'hp', ['horse power', 'bhp']),
            u('BTUh', 'BTU per hour', 'BTU/h', 'BTU/hour', ['btu/h', 'btu per hour']),
        ],
    },
    frequency: {
        emoji: '📻', title: 'Frequency', units: [
            u('Hz', 'hertz', 'Hz', 'Hz', ['hertz']),
            u('kHz', 'kilohertz', 'kHz', 'kHz', ['kilohertz']),
            u('MHz', 'megahertz', 'MHz', 'MHz', ['megahertz']),
            u('GHz', 'gigahertz', 'GHz', 'GHz', ['gigahertz']),
            u('rpm', 'revolutions per minute', 'rpm', 'rpm', ['revs per minute']),
        ],
    },
};

/** Converts with mathjs. Throws if the units don't match (shouldn't happen inside one category). */
function convertUnits(amount, from, to) {
    return math.unit(amount, from.math).toNumber(to.math);
}

module.exports = { CATEGORIES, convertUnits };
