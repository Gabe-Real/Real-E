const { SlashCommandBuilder, InteractionContextType, AttachmentBuilder } = require('discord.js');
const { text, heading, section, buttons, v2, notice } = require('../../utils/ui');
const { CATEGORIES, DESCRIPTIONS, TEXT_AMOUNT, unitChoices, convert, UserError } = require('../../modules/convert');
const { colourSwatch } = require('../../modules/convert/special');

const AMOUNT_HELP = {
    colour: 'The colour, e.g. #ff8800, f80, 255 136 0 or 32 100 50',
    base: 'The number, e.g. 101101, ff or 255',
    minecraft: 'Items (e.g. 5000) or coordinates (e.g. 800 -1200 or 800 64 -1200)',
};

function buildData() {
    const data = new SlashCommandBuilder()
        .setName('convert')
        .setDescription('Convert units, currencies, colours, number bases and Minecraft amounts')
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM);

    for (const [key, cat] of Object.entries(CATEGORIES)) {
        data.addSubcommand(sub => {
            sub.setName(key).setDescription(`${cat.title}: ${DESCRIPTIONS[key]}`.slice(0, 100));
            if (TEXT_AMOUNT.has(key)) {
                sub.addStringOption(o => o.setName('amount').setDescription(AMOUNT_HELP[key]).setRequired(true).setMaxLength(100));
            } else {
                sub.addNumberOption(o => o.setName('amount').setDescription('How much to convert').setRequired(true));
            }
            sub.addStringOption(o => o.setName('from').setDescription('Convert from (start typing to search)').setRequired(true).setAutocomplete(true).setMaxLength(60));
            sub.addStringOption(o => o.setName('to').setDescription('Convert to (start typing to search)').setRequired(true).setAutocomplete(true).setMaxLength(60));
            if (key === 'minecraft') {
                sub.addIntegerOption(o => o.setName('stack_size').setDescription('Items per stack (default 64)')
                    .addChoices(
                        { name: '64 (most items)', value: 64 },
                        { name: '16 (ender pearls, eggs, signs...)', value: 16 },
                        { name: '1 (tools, armour...)', value: 1 },
                    ));
            }
            return sub;
        });
    }
    return data;
}

/** Swap button: convert the other way. Skipped if it wouldn't fit in Discord's 100-character button ID. */
function swapButton(category, stackSize, from, to, amount) {
    const id = ['convert', 'swap', category, stackSize, to, from, amount].join(':');
    return id.length <= 100 ? buttons({ id, label: 'Swap', emoji: '🔄' }) : null;
}

/** Runs the conversion and builds the reply (Components V2, plus a colour swatch file when needed). */
async function buildReply(category, amount, from, to, stackSize) {
    const out = await convert(category, amount, from, to, { stackSize });
    const components = [heading(out.title, out.sub)];
    const files = [];

    if (out.rgb) {
        components.push(section(`# ${out.result}\n${out.all}`, 'attachment://swatch.png'));
        files.push(new AttachmentBuilder(colourSwatch(out.rgb), { name: 'swatch.png' }));
    } else {
        components.push(text(`# ${out.result}`));
    }
    if (out.note) components.push(text(`-# ${out.note}`));

    const swap = swapButton(category, stackSize, from, to, out.swapAmount);
    if (swap) components.push(swap);
    return { ...v2(components), files };
}

function errorReply(err) {
    if (err instanceof UserError) return notice('🤔 Can\'t convert that', err.message, { ephemeral: true });
    console.error('[convert]', err);
    return notice('⚠️ Something went wrong', 'Try again in a moment', { ephemeral: true });
}

module.exports = {
    data: buildData(),

    async execute(interaction) {
        const category = interaction.options.getSubcommand();
        const amount = TEXT_AMOUNT.has(category)
            ? interaction.options.getString('amount', true)
            : String(interaction.options.getNumber('amount', true));
        const from = interaction.options.getString('from', true);
        const to = interaction.options.getString('to', true);
        const stackSize = interaction.options.getInteger('stack_size') ?? 64;

        // Exchange rates come from the internet, which can take a few seconds.
        if (category === 'currency') {
            let payload;
            try {
                await interaction.deferReply();
                payload = await buildReply(category, amount, from, to, stackSize);
            } catch (err) {
                // The deferred reply is public, so swap it for the (private) error message.
                await interaction.deleteReply().catch(() => {});
                return interaction.followUp(errorReply(err));
            }
            return interaction.editReply(payload);
        }

        try {
            return await interaction.reply(await buildReply(category, amount, from, to, stackSize));
        } catch (err) {
            return interaction.reply(errorReply(err));
        }
    },

    async autocomplete(interaction) {
        const category = interaction.options.getSubcommand();
        const focused = interaction.options.getFocused(true);
        if (focused.name !== 'from' && focused.name !== 'to') return interaction.respond([]);
        return interaction.respond(unitChoices(category, focused.value));
    },

    // 🔄 Swap: convert:swap:<category>:<stackSize>:<from>:<to>:<amount>
    async handleButton(interaction) {
        const [, action, category, stackSize, from, to, ...rest] = interaction.customId.split(':');
        if (action !== 'swap' || !CATEGORIES[category]) return;
        const amount = rest.join(':');
        try {
            if (category === 'currency') await interaction.deferUpdate();
            const payload = await buildReply(category, amount, from, to, Number(stackSize) || 64);
            const edit = { ...payload, attachments: [] };
            return category === 'currency' ? interaction.editReply(edit) : interaction.update(edit);
        } catch (err) {
            const reply = errorReply(err);
            return interaction.deferred ? interaction.followUp(reply) : interaction.reply(reply);
        }
    },
};
