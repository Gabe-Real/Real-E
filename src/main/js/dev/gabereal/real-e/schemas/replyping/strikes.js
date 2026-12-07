const mongoose = require('mongoose');

// How many times someone has reply pinged a protected user, for stacking timeouts.
// The count starts again from 0 once they go longer than the server's reset time without doing it.
const strikeSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    userId: { type: String, required: true },
    count: { type: Number, default: 0 },
    lastAt: { type: Date, default: Date.now },
});

strikeSchema.index({ guildId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('ReplyPingStrike', strikeSchema);
