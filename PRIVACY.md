# Real-E Privacy Policy

*Last updated: 26 November 2026*

Real-E is a private Discord bot run by **Gabe_Real** ("I", "me"). It's only used in a small number of approved servers.
This policy explains what Real-E collects, why, who else is involved, and how to get your data deleted.

If you have questions, ask in [my Discord server](https://discord.gabereal.co.uk) or [open an issue on GitHub](https://github.com/Gabe-Real/Real-E/issues).

## The short version

- Real-E only keeps what it needs for its features to work (mostly Discord IDs, moderation records and server settings).
- It doesn't sell your data, use it for adverts, or share it with anyone except the services needed to run the bot.
- You can see this summary and ask for your data to be deleted with **`/privacy`**.

## What Real-E collects

**Discord IDs and names.** User, server, channel, role and message IDs, plus usernames, so features know who and where things belong to.

**Moderation records** (only in servers that use these features):
- Cases, warnings and temporary bans: the user, the moderator, the reason, the duration and any evidence link
- Moderator notes written about a user
- Ban sync records shared between servers in the same ban sync network

**Things people create**, such as tags (with the creator's ID), welcome messages, reaction roles, pinboard posts and YouTube/Twitch alert settings.

**Access requests** (`/request`): your user ID, the server's name, ID and member count, the invite you sent, your role there, your reason, and the decision and any note from Real-E staff.

**Real-E staff**: who has staff access, and a log of the staff actions they take.

**Command logs**: when you use a command, the bot's console shows your username and ID, the server, the command and the options you picked. Free text (like reasons or messages) is hidden. This is only used to fix problems and isn't kept long-term.

## Message content

Real-E can read messages in servers it's in, but it **doesn't store them in its database**. It reads them to:
- reply to **quick tags** and enforce **reply-ping** and **banned reaction** rules
- check **Minecraft logs** posted in log parser channels, or ones you right-click. Logs are downloaded, checked, and held in memory for a few hours so the "Upload to mclo.gs" button works, and are never saved
- post **message logs** (edited/deleted messages) and **ticket transcripts** into channels the server's staff chose. These are kept in Discord, not by Real-E

## Who else is involved

| Service | Why |
|---|---|
| [Discord](https://discord.com/privacy) | Real-E runs on Discord |
| [Cybrancee](https://cybrancee.com) | Hosts the bot (UK) |
| [MongoDB](https://www.mongodb.com/legal/privacy) | Stores the database |
| [mclo.gs](https://mclo.gs) | Only if someone presses "Upload to mclo.gs" on a log |
| Paste sites, YouTube, Twitch | Real-E fetches public pastes, videos and streams. None of your data is sent to them |

## Why Real-E uses your data

To provide the features servers turn on, keep those servers safe (moderation), stop the bot being misused, and fix bugs.
Under UK data protection law this is based on **legitimate interests**: running the bot in the way server staff and users expect.

## How long it's kept

- **Moderation records, notes, tags and settings** stay until server staff remove them, or you ask for deletion.
- **Access requests** and **staff logs** are kept so decisions can be checked later, until you ask for deletion.
- **Console logs** are temporary.
- **Minecraft logs** are never stored, only held in memory for a few hours.

## Deleting your data

Use **`/privacy`** and press **Request deletion**, or message me in [my Discord server](https://discord.gabereal.co.uk).
I'll delete or anonymise your data within **30 days**. Moderation records may be kept if a server's staff genuinely need
them to keep their server safe. If that applies, I'll tell you.

You can also ask what data Real-E holds about you, or for it to be corrected, the same way.

## Children

You must meet Discord's minimum age to use Discord, and so Real-E.

## Terms of Service

The rules for using Real-E are in the [Terms of Service](TERMS.md).

## Changes

If this policy changes, the date at the top will be updated, and big changes will be announced in Real-E's update posts.
