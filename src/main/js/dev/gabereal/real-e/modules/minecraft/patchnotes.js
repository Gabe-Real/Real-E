// Minecraft: Java Edition patch notes from Mojang's launcher feed, turned into Discord messages.
// Based on how Cozy (QuiltMC's bot) does it: same feed, same "Read more..." link to quiltmc.org.
const {
    ContainerBuilder, TextDisplayBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags,
} = require('discord.js');

const ORIGIN = 'https://launchercontent.mojang.com';
const FEED = `${ORIGIN}/v2/javaPatchNotes.json`;
const USER_AGENT = 'Real-E Discord bot (https://github.com/Gabe-Real/Real-E)';
const GREEN = 0x57F287;
const MAX_BODY = 3000;           // Components V2 allows 4000 characters of text per message in total
const FEED_CACHE = 60_000;

let feedCache = { at: 0, entries: [] };

async function getJson(url) {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
    return res.json();
}

/** Every patch note Mojang lists, newest first. Cached for a minute. */
async function getEntries({ fresh = false } = {}) {
    if (!fresh && feedCache.entries.length && Date.now() - feedCache.at < FEED_CACHE) return feedCache.entries;
    const data = await getJson(FEED);
    const entries = (data.entries ?? [])
        .filter(e => e?.id && e.contentPath)
        .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
    feedCache = { at: Date.now(), entries };
    return entries;
}

/** The cached list without waiting (for autocomplete). Refreshes in the background if it's old. */
function cachedEntries() {
    if (Date.now() - feedCache.at > FEED_CACHE) getEntries().catch(() => {});
    return feedCache.entries;
}

/** The full patch note (with its HTML body) for one feed entry. */
async function getNote(entry) {
    const note = await getJson(`${ORIGIN}/v2/${entry.contentPath}`);
    return { ...entry, ...note };
}

/** Finds an entry by version ("26.4", "26.4-rc-1"), id or title. With no version, the newest one. */
async function findEntry(version) {
    const entries = await getEntries();
    if (!version) return entries[0] ?? null;
    const q = version.trim().toLowerCase();
    return entries.find(e => e.version.toLowerCase() === q)
        ?? entries.find(e => e.id.toLowerCase() === q)
        ?? entries.find(e => e.title.toLowerCase() === q)
        ?? null;
}

// ─── HTML → Discord markdown ───────────────────────────────────────────────────────────

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', times: '×' };

function decodeEntities(s) {
    return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
        if (e[0] === '#') {
            const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
            return Number.isFinite(code) ? String.fromCodePoint(code) : m;
        }
        return ENTITIES[e.toLowerCase()] ?? m;
    });
}

/**
 * Turns Mojang's patch note HTML into Discord markdown: headings, bold/italic/code, links, nested
 * bullet lists and quotes. Images are left out (Discord can't show them inline in text).
 */
function htmlToMarkdown(html) {
    const out = [];                 // finished pieces of text
    const quoteStack = [];          // text collected inside <blockquote>, prefixed with "> " at the end
    const linkStack = [];           // { href, start } for <a> tags
    let listDepth = 0;
    const write = (s) => (quoteStack.length ? quoteStack[quoteStack.length - 1] : out).push(s);
    const current = () => (quoteStack.length ? quoteStack[quoteStack.length - 1] : out);

    const re = /<(\/?)([a-zA-Z0-9]+)([^>]*)>|([^<]+)/g;
    let m;
    while ((m = re.exec(html.replace(/​/g, '')))) {
        const [, closing, rawTag, attrs, textNode] = m;
        if (textNode !== undefined) {
            // HTML squashes runs of whitespace/newlines into one space.
            const t = decodeEntities(textNode.replace(/\s+/g, ' '));
            if (t.trim() || /\S$/.test(current().at(-1) ?? '')) write(t);
            continue;
        }
        const tag = rawTag.toLowerCase();
        const open = !closing;

        if (/^h[1-6]$/.test(tag)) {
            write(open ? `\n\n${'#'.repeat(Math.min(Number(tag[1]), 3))} ` : '\n');
        } else if (tag === 'p' || tag === 'div') {
            write('\n\n');
        } else if (tag === 'br') {
            write('\n');
        } else if (tag === 'hr') {
            write('\n\n───────────\n\n');
        } else if (tag === 'strong' || tag === 'b') {
            write('**');
        } else if (tag === 'em' || tag === 'i') {
            write('_');
        } else if (tag === 'code') {
            write('`');
        } else if (tag === 'ul' || tag === 'ol') {
            // Only the outermost list gets space around it, so nested items sit right under their parent.
            if (open && listDepth === 0) write('\n');
            listDepth = Math.max(0, listDepth + (open ? 1 : -1));
            if (!open && listDepth === 0) write('\n');
        } else if (tag === 'li') {
            if (open) write(`\n${'  '.repeat(Math.max(0, listDepth - 1))}- `);
        } else if (tag === 'a') {
            if (open) {
                const href = /href\s*=\s*"?([^"\s>]+)"?/i.exec(attrs)?.[1];
                linkStack.push({ href: href ? decodeEntities(href) : null, start: current().length });
            } else {
                const link = linkStack.pop();
                if (link?.href) {
                    const parts = current().splice(link.start);
                    const label = parts.join('').trim() || link.href;
                    write(`[${label}](${link.href})`);
                }
            }
        } else if (tag === 'blockquote') {
            if (open) quoteStack.push([]);
            else if (quoteStack.length) {
                const inner = tidy(quoteStack.pop().join(''));
                write(`\n\n${inner.split('\n').map(l => `> ${l}`).join('\n')}\n\n`);
            }
        }
        // Anything else (img, span, etc.) is skipped, but the text inside it is kept.
    }
    while (quoteStack.length) out.push(quoteStack.shift().join(''));
    return tidy(out.join(''));
}

/** Removes stray spaces at line edges and more than one blank line in a row. */
function tidy(s) {
    return s
        .split('\n').map(l => l.replace(/[ \t]+$/, '').replace(/^(\s*- |> |#{1,3} )\s+/, '$1')).join('\n')
        .replace(/^[ \t]+(?![-\s])/gm, '')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/\*\*\s*\*\*/g, '')
        .trim();
}

/** Cuts at the last full line before `max` characters. Returns the text and how many lines were left out. */
function truncate(markdown, max = MAX_BODY) {
    if (markdown.length <= max) return { text: markdown, remaining: 0 };
    const cut = markdown.slice(0, max);
    const text = cut.slice(0, Math.max(cut.lastIndexOf('\n'), 0)) || cut;
    const remaining = markdown.slice(text.length).split('\n').filter(l => l.trim()).length;
    return { text: text.trimEnd(), remaining };
}

// ─── Discord message ───────────────────────────────────────────────────────────────────

const readMoreUrl = (version) => `https://quiltmc.org/mc-patchnotes/#${encodeURIComponent(version)}`;

/** Thread name like Cozy uses: "Minecraft 26.4 Pre-Release 3" → "26.4 Pre-Release 3". */
function threadName(title) {
    return (/^minecraft /i.test(title) ? title.split(' ').slice(1).join(' ') : title).slice(0, 100);
}

/**
 * The patch note card: a green box with the title, the notes (cut to fit), and a "Read more..." button.
 * `header` is the optional text above the box (role ping + custom message).
 */
function buildCard(note, { header = '', allowedMentions = { parse: [] } } = {}) {
    const body = htmlToMarkdown(note.body ?? '');
    const room = MAX_BODY - header.length;
    const { text, remaining } = truncate(body, Math.max(1000, room));
    const url = readMoreUrl(note.version);
    const date = Date.parse(note.date);

    const container = new ContainerBuilder()
        .setAccentColor(GREEN)
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`### ${note.title}\n${text}${remaining ? `\n\n[... ${remaining} more lines]` : ''}`))
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(
            `-# ${note.type === 'release' ? 'Release' : 'Snapshot'}${Number.isFinite(date) ? ` · <t:${Math.floor(date / 1000)}:D>` : ''} · URL: ${url}`,
        ));

    const components = [];
    if (header) components.push(new TextDisplayBuilder().setContent(header));
    components.push(
        container,
        new ActionRowBuilder().addComponents(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Read more...').setEmoji('🔗').setURL(url)),
    );
    return { components, flags: MessageFlags.IsComponentsV2, allowedMentions };
}

module.exports = {
    getEntries, cachedEntries, getNote, findEntry,
    htmlToMarkdown, truncate, buildCard, threadName, readMoreUrl,
    FEED, ORIGIN,
};
