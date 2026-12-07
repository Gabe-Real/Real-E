# Moderation & Cases

Every moderation action in Real-E gets a **numbered case**, so you always have a record of who did what and why.

## Actions

| Command | What it does |
|---|---|
| `/ban` | Ban a user by ID or username. Add a `time` (like `2d`) for a temp ban. Temp bans survive restarts. |
| `/unban` | Unban a user by ID. |
| `/kick` | Kick a member. |
| `/mute user` / `/mute clear` | Time someone out, or remove the timeout. |
| `/warn user` | Warn a user. Real-E can punish automatically at a threshold. |
| `/disconnect` | Kick someone out of their voice channel. |

## The case system

- **`/case view`**: look up a case by number. Start typing to search.
- **`/case edit`**: change the reason, evidence or image on a case.
- **`/case list`**: browse every case, filtered by user, moderator or action.
- **`/history`**: see every case for one user.
- **Right-click a user → Apps → Mod History**: the same thing, quicker.

Lookups are private by default. Set `public: True` to show them in the channel. Mentions are always switched off, so looking up a case never pings anyone.

## Warnings

Set up automatic punishments with **`/warn config`**: choose how many warnings trigger an action, and which action. Use `/warn view` to check a user and `/warn clear` to reset them.

## Notes

Moderator notes are private records about a user (up to 3 per user): `/notes add`, `/notes view`, `/notes remove`, `/notes purge`.

## Logs

- **`/logs modlogs`**: where mod actions are posted.
- **`/logs msglogs`**: where edited and deleted messages are posted.

## Other protection

- **Reply-ping protection** (`/replyping`): stop people reply-pinging certain members, with timeouts that can get longer each time ("stacking").
- **Banned reactions** (`/bannedreactions`): block specific emojis from being used as reactions.
- **Ban sync** (`/bansync`): share bans across a network of servers.
- **Tickets** (`/tickets`): a ticket system with HTML transcripts saved to an archive channel.

Full options for every command: [Moderation commands](../commands/moderation.md).
