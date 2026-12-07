const mongoose = require('mongoose');

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// The default "stacking" ladder: 1st reply ping = 1 minute, 2nd = 2 minutes, then 15m, 1h, 1d, 1w.
// Anything past the end of the ladder keeps using the last step.
const DEFAULT_STEPS = [MINUTE, 2 * MINUTE, 15 * MINUTE, HOUR, DAY, 7 * DAY];

const replypingSchema = new mongoose.Schema({
    guildId: {
        type: String,
        required: true,
        unique: true
    },
    protectedUsers: [{
        userId: {
            type: String,
            required: true
        },
        timeout: {
            type: Number,
            default: 10 * 60 * 1000
        }
    }],
    exemptRoles: [{
        type: String
    }],
    exemptChannels: [{
        type: String
    }],
    // Stacking timeouts: each reply ping gets a longer timeout than the last.
    // When on, this ladder is used instead of each protected user's own timeout.
    stacking: {
        enabled: { type: Boolean, default: false },
        steps: { type: [Number], default: () => DEFAULT_STEPS.slice() },  // ms
        resetAfter: { type: Number, default: DAY },                       // ms without a reply ping before the count goes back to 0
    },
});

module.exports = mongoose.model('AntiReply', replypingSchema);
module.exports.DEFAULT_STEPS = DEFAULT_STEPS;
