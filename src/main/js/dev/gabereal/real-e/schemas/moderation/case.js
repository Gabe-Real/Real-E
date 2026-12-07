const mongoose = require('mongoose');

// One moderation action (warn, mute, kick, ban, ...) with a number that's unique within its server.
const caseSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    caseId: { type: Number, required: true },
    action: {
        type: String,
        required: true,
        enum: ['warn', 'clearwarns', 'mute', 'unmute', 'kick', 'ban', 'tempban', 'unban'],
    },
    userId: { type: String, required: true },
    userTag: String,
    moderatorId: { type: String, required: true },
    moderatorTag: String,
    reason: { type: String, default: 'No reason provided' },
    duration: String,    // e.g. "2d" for mutes and temp bans
    evidence: String,    // screenshot / proof link, or a short note
    // An image uploaded with /case edit. It's posted in the mod log channel and we keep a pointer to
    // that message, because Discord image links expire; the fresh link is fetched each time the case is shown.
    evidenceFile: {
        channelId: String,
        messageId: String,
        url: String,     // backup link, refreshed with Discord if the message can't be read
    },
    editedBy: String,    // last moderator to edit the case
    editedAt: Date,
}, { timestamps: true });

caseSchema.index({ guildId: 1, caseId: 1 }, { unique: true });
caseSchema.index({ guildId: 1, userId: 1, createdAt: -1 });

module.exports = mongoose.model('ModCase', caseSchema);
