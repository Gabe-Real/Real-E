// Keeps the last 30 minutes of speed readings so /status can draw a chart.
// Every 30 seconds it records how fast Real-E is talking to Discord and to MongoDB,
// plus memory, CPU and event loop delay. Nothing is saved to disk; it starts fresh on restart.
const { Routes } = require('discord.js');
const mongoose = require('mongoose');

const INTERVAL = 30_000;
const WINDOW = 30 * 60_000;
const STATUS_PAGE = 'https://discordstatus.com';
// Discord's own "API Response Time" chart on discordstatus.com (one reading every 5 minutes).
const API_METRIC = `${STATUS_PAGE}/metrics-display/5k2rt9f7pmny/day.json`;

const samples = [];       // { t, ws, rest, db, loop, cpu, memory, heap }
let apiPoints = [];       // { t, value } from discordstatus.com
let apiFetchedAt = 0;
let summaryCache = { at: 0, data: null };
let started = false;
let startedAt = Date.now();

// Event loop delay: a timer that should fire every 500ms; how late it fires is how busy Real-E is.
const LAG_TICK = 500;
let lagTotal = 0, lagCount = 0, lagTimer = null, lagExpected = 0;
function startLagTimer() {
    lagExpected = performance.now() + LAG_TICK;
    lagTimer = setInterval(() => {
        const now = performance.now();
        lagTotal += Math.max(0, now - lagExpected);
        lagCount++;
        lagExpected = now + LAG_TICK;
    }, LAG_TICK).unref();
}
let lastCpu = process.cpuUsage();
let lastCpuAt = process.hrtime.bigint();

const round = (n) => (n == null || Number.isNaN(n) ? null : Math.round(n));

async function time(fn) {
    const start = performance.now();
    try {
        await fn();
        return performance.now() - start;
    } catch {
        return null;
    }
}

/** How long a small authenticated request to Discord takes, in ms. */
const restPing = (client) => time(() => client.rest.get(Routes.user('@me')));

/** How long MongoDB takes to answer a ping, in ms (null if it isn't connected). */
const dbPing = () => mongoose.connection.readyState === 1
    ? time(() => mongoose.connection.db.admin().ping())
    : Promise.resolve(null);

/** CPU used by Real-E since the last call, as a % of one core. */
function cpuPercent() {
    const now = process.hrtime.bigint();
    const usage = process.cpuUsage(lastCpu);
    const elapsed = Number(now - lastCpuAt) / 1000; // microseconds
    lastCpu = process.cpuUsage();
    lastCpuAt = now;
    return elapsed > 0 ? ((usage.user + usage.system) / elapsed) * 100 : 0;
}

/** Average event loop delay since the last call, in ms. High numbers mean Real-E is busy or stuck. */
function loopMs() {
    const mean = lagCount ? lagTotal / lagCount : 0;
    lagTotal = 0;
    lagCount = 0;
    return mean;
}

function trim() {
    const cutoff = Date.now() - WINDOW;
    while (samples.length && samples[0].t < cutoff) samples.shift();
    apiPoints = apiPoints.filter(p => p.t >= cutoff);
}

async function fetchJson(url) {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return res.json();
}

/** Discord's API response time from discordstatus.com, refreshed at most every 5 minutes. */
async function refreshApiMetric(force = false) {
    if (!force && Date.now() - apiFetchedAt < 5 * 60_000) return;
    apiFetchedAt = Date.now();
    try {
        const json = await fetchJson(API_METRIC);
        const seen = new Set();
        apiPoints = (json.metrics?.[0]?.data ?? [])
            .map(p => ({ t: p.timestamp * 1000, value: p.value }))
            .filter(p => !seen.has(p.t) && seen.add(p.t))
            .sort((a, b) => a.t - b.t);
        trim();
    } catch {
        // The status page being down shouldn't break anything; the chart just skips that line.
    }
}

/** Overall Discord status, current incidents and anything not working (cached for 1 minute). */
async function discordSummary() {
    if (summaryCache.data && Date.now() - summaryCache.at < 60_000) return summaryCache.data;
    try {
        const json = await fetchJson(`${STATUS_PAGE}/api/v2/summary.json`);
        summaryCache = {
            at: Date.now(),
            data: {
                indicator: json.status?.indicator ?? 'none',
                description: json.status?.description ?? 'Unknown',
                incidents: (json.incidents ?? []).map(i => ({ name: i.name, status: i.status, url: i.shortlink })),
                broken: (json.components ?? [])
                    .filter(c => !c.group && c.status !== 'operational')
                    .map(c => ({ name: c.name, status: c.status.replace(/_/g, ' ') })),
            },
        };
    } catch {
        summaryCache = { at: Date.now(), data: null };
    }
    return summaryCache.data;
}

/** Take one reading right now and add it to the history. */
async function sample(client) {
    const [rest, db] = await Promise.all([restPing(client), dbPing()]);
    const mem = process.memoryUsage();
    const entry = {
        t: Date.now(),
        ws: client.ws.ping >= 0 ? client.ws.ping : null,
        rest: round(rest),
        db: round(db),
        loop: Math.round(loopMs() * 10) / 10,
        cpu: Math.round(cpuPercent() * 10) / 10,
        memory: mem.rss / 1024 / 1024,
        heap: mem.heapUsed / 1024 / 1024,
    };
    samples.push(entry);
    trim();
    return entry;
}

/**
 * Fresh numbers for a command reply without adding a point to the chart
 * (an extra point a few seconds after a scheduled one made the lines jump).
 * Event loop and CPU come from the last scheduled reading, since they need a time window.
 */
async function live(client) {
    const [rest, db] = await Promise.all([restPing(client), dbPing()]);
    const last = samples.at(-1);
    return {
        t: Date.now(),
        ws: client.ws.ping >= 0 ? client.ws.ping : null,
        rest: round(rest),
        db: round(db),
        loop: last?.loop ?? 0,
        cpu: last?.cpu ?? 0,
        memory: process.memoryUsage().rss / 1024 / 1024,
    };
}

/** Start recording. Call once when the bot is ready. */
function startStatusMonitor(client) {
    if (started) return;
    started = true;
    startedAt = Date.now();
    startLagTimer();
    const tick = () => Promise.all([sample(client), refreshApiMetric()]).catch(() => {});
    tick();
    setInterval(tick, INTERVAL).unref();
}

module.exports = {
    startStatusMonitor,
    sample,
    live,
    discordSummary,
    refreshApiMetric,
    getSamples: () => samples.slice(),
    getApiPoints: () => apiPoints.slice(),
    monitorStartedAt: () => startedAt,
    WINDOW,
    INTERVAL,
    STATUS_PAGE,
};
