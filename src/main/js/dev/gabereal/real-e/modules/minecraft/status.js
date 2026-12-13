// Minecraft server status from mcsrvstat.us (which caches each server for 5 minutes).
const API = 'https://api.mcsrvstat.us';
const USER_AGENT = 'Real-E Discord bot (https://github.com/Gabe-Real/Real-E)';

/** A hostname or IP, with an optional :port. */
const ADDRESS = /^(?=.{1,253}(:\d{1,5})?$)[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*(:\d{1,5})?$/i;

class StatusError extends Error {}

/**
 * Looks up a server. Returns { online, address, ... } or throws StatusError with a message for the user.
 * @param {string} address  e.g. "play.hypixel.net" or "1.2.3.4:25565"
 * @param {'java'|'bedrock'} edition
 */
async function getStatus(address, edition = 'java') {
    const clean = address.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();
    if (!ADDRESS.test(clean)) throw new StatusError('That doesn\'t look like a server address. Try something like `play.example.com` or `1.2.3.4:25565`');

    const url = `${API}/${edition === 'bedrock' ? 'bedrock/' : ''}3/${encodeURIComponent(clean)}`;
    let res;
    try {
        res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(15_000) });
    } catch {
        throw new StatusError('Couldn\'t reach the status service right now. Try again in a minute');
    }
    if (!res.ok) throw new StatusError(`The status service had a problem (${res.status}). Try again in a minute`);
    const d = await res.json();

    const iconMatch = typeof d.icon === 'string' ? /^data:image\/png;base64,(.+)$/.exec(d.icon) : null;
    return {
        online: Boolean(d.online),
        address: clean,
        hostname: d.hostname ?? null,
        ip: d.ip || null,
        port: d.port || null,
        version: typeof d.version === 'string' ? d.version : null,
        software: d.software ?? null,
        motd: Array.isArray(d.motd?.clean) ? d.motd.clean.map(l => l.trim()).filter(Boolean) : [],
        players: d.players ? {
            online: d.players.online ?? 0,
            max: d.players.max ?? 0,
            list: (d.players.list ?? []).map(p => p.name).filter(Boolean),
        } : null,
        gamemode: d.gamemode ?? null,
        icon: iconMatch ? Buffer.from(iconMatch[1], 'base64') : null,
        cachedAt: d.debug?.cachetime ? d.debug.cachetime * 1000 : null,
        eulaBlocked: Boolean(d.eula_blocked),
    };
}

module.exports = { getStatus, StatusError };
