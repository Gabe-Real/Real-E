# Moderation

Ban, kick, mute, warn and keep track of everything with the case system.

## /ban

Ban a user by ID or username, optionally for a set time

| Option | Type | Required | What it does |
|---|---|---|---|
| `target` | User | Yes | The user to ban |
| `reason` | Text | Yes | The reason for the ban |
| `time` | Text | No | Ban duration (e.g. 10m, 1h, 2d, 1y). Leave empty for permanent. |
| `image` | Text | No | Image proof of ban (e.g. a screenshot of the ban message). Leave empty for none. |

## /bannedreactions

Manage banned reactions in this server.

### /bannedreactions add

Ban an emoji from being used in reactions.

| Option | Type | Required | What it does |
|---|---|---|---|
| `emoji` | Text | Yes | Emoji to ban (custom or default). |

### /bannedreactions remove

Unban a previously banned emoji.

| Option | Type | Required | What it does |
|---|---|---|---|
| `emoji` | Text | Yes | Emoji to unban. |

### /bannedreactions list

List all banned reactions.

_No options._

## /case

Look up or edit a moderation case

### /case view

Show a case

| Option | Type | Required | What it does |
|---|---|---|---|
| `id` | Number | Yes | Case number (start typing to search) |

### /case edit

Edit the reason, evidence or image on a case

| Option | Type | Required | What it does |
|---|---|---|---|
| `id` | Number | Yes | Case number (start typing to search) |

### /case delete

Delete a case (Manage Server only)

| Option | Type | Required | What it does |
|---|---|---|---|
| `id` | Number | Yes | Case number (start typing to search) |

### /case list

Browse every case in this server

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | No | Only cases against this user |
| `moderator` | User | No | Only cases by this moderator |
| `action` | Text | No | Only this type of action |
| `public` | True/False | No | Show this to everyone in the channel? (default: only you) |

## /clear

Delete messages in the channel you run it in. Pick a filter, then how many matching messages to delete. Every filter can also be narrowed with `user` and `text`. The reply is only shown to you.

- Pinned messages are skipped. Messages older than 14 days are deleted too, but Discord only allows those one at a time, so they're slower (about one a second). The reply shows progress and says how many were old.
- Deleting more than 50 asks you to confirm first.
- The mod log gets the count, filter, channel and moderator, with an HTML transcript of the deleted messages attached.
- You need **Manage Messages**, and so does Real-E (plus **Read Message History**).

### /clear all

Delete the last messages, whoever sent them

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Whole number | Yes | How many matching messages to delete (1-500) |
| `user` | User | No | Only messages from this person |
| `text` | Text | No | Only messages containing this text |

### /clear user

Delete messages from one person

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | Whose messages to delete |
| `amount` | Whole number | Yes | How many matching messages to delete (1-500) |
| `text` | Text | No | Only messages containing this text |

### /clear bots

Delete messages from bots

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Whole number | Yes | How many matching messages to delete (1-500) |
| `user` | User | No | Only messages from this person |
| `text` | Text | No | Only messages containing this text |

### /clear humans

Delete messages from people (not bots)

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Whole number | Yes | How many matching messages to delete (1-500) |
| `user` | User | No | Only messages from this person |
| `text` | Text | No | Only messages containing this text |

### /clear links

Delete messages with links

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Whole number | Yes | How many matching messages to delete (1-500) |
| `user` | User | No | Only messages from this person |
| `text` | Text | No | Only messages containing this text |

### /clear attachments

Delete messages with images or files

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Whole number | Yes | How many matching messages to delete (1-500) |
| `user` | User | No | Only messages from this person |
| `text` | Text | No | Only messages containing this text |

### /clear embeds

Delete messages with embeds

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Whole number | Yes | How many matching messages to delete (1-500) |
| `user` | User | No | Only messages from this person |
| `text` | Text | No | Only messages containing this text |

### /clear mentions

Delete messages that @mention someone

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Whole number | Yes | How many matching messages to delete (1-500) |
| `user` | User | No | Only messages from this person |
| `text` | Text | No | Only messages containing this text |

### /clear contains

Delete messages containing some text

| Option | Type | Required | What it does |
|---|---|---|---|
| `text` | Text | Yes | Delete messages with this text in them |
| `amount` | Whole number | Yes | How many matching messages to delete (1-500) |
| `user` | User | No | Only messages from this person |

### /clear stickers

Delete messages with stickers

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Whole number | Yes | How many matching messages to delete (1-500) |
| `user` | User | No | Only messages from this person |
| `text` | Text | No | Only messages containing this text |

### /clear invites

Delete messages with Discord invite links

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Whole number | Yes | How many matching messages to delete (1-500) |
| `user` | User | No | Only messages from this person |
| `text` | Text | No | Only messages containing this text |

## /disconnect

Disconnects a user from their voice channel.

| Option | Type | Required | What it does |
|---|---|---|---|
| `target` | User | Yes | The user to disconnect |

## /dm

DM a user

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | The user to dm |
| `message` | Text | Yes | The message to send |

## /history

See every moderation case for a user

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | Who to look up |
| `public` | True/False | No | Show this to everyone in the channel? (default: only you) |

## /kick

Select a member and kick them.

| Option | Type | Required | What it does |
|---|---|---|---|
| `target` | User | Yes | The member to kick |
| `reason` | Text | Yes | The reason for kicking |

## /modmsg

Send a message... but classy moderation style :)

| Option | Type | Required | What it does |
|---|---|---|---|
| `message` | Text | Yes | The message to send |

## /mute

Mute a user for a period of time or unmute them

### /mute user

Mute a user

| Option | Type | Required | What it does |
|---|---|---|---|
| `target` | User | Yes | User to mute |
| `time` | Text | Yes | Mute time (e.g., 10m, 2h, 1d) |
| `reason` | Text | No | Reason for mute |

### /mute clear

Unmute a user

| Option | Type | Required | What it does |
|---|---|---|---|
| `target` | User | Yes | User to unmute |

## /notes

Manage moderator notes

### /notes add

Add a note to a user. Note: you can only add up to 3 per user.

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | User |
| `note` | Text | Yes | Note content |

### /notes view

View notes for a user

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | User |

### /notes remove

Remove a note by ID

| Option | Type | Required | What it does |
|---|---|---|---|
| `note_id` | Text | Yes | Note ID |

### /notes purge

Purge all notes for a user

| Option | Type | Required | What it does |
|---|---|---|---|
| `target` | User | Yes | The user whose notes to purge |

## /post

Make the bot say something.

### /post message

Post a message (opens a text box)

| Option | Type | Required | What it does |
|---|---|---|---|
| `channel` | Channel | No | The channel to post to (defaults to this channel) |

### /post embed

Post an embed

| Option | Type | Required | What it does |
|---|---|---|---|
| `channel` | Channel | No | The channel to post to (defaults to this channel) |
| `style` | Text | No | Choose a style preset |
| `title` | Text | No | Title of the embed |
| `description` | Text | No | Description text |
| `color` | Text | No | Hex color (e.g., #3498db) |
| `thumbnail` | Text | No | Thumbnail image URL |
| `image` | Text | No | Main image URL |
| `timestamp` | True/False | No | Add a timestamp? |
| `footer` | Text | No | Footer text |

## /slowmode

Set slowmode for the current channel via popup input

_No options._

## /tickets

Manage tickets

### /tickets send

Send the ticket message

| Option | Type | Required | What it does |
|---|---|---|---|
| `name` | Text | Yes | The name of the open select menu content |
| `message_id` | Text | Yes | The id of the message you want to send |

### /tickets setup

Setup the ticket category

| Option | Type | Required | What it does |
|---|---|---|---|
| `category` | Channel | Yes | The category to setup the ticket category in |
| `archive` | Channel | Yes | The archive channel to send ticket logs to |

### /tickets remove

Disable the ticket system

_No options._

## /unban

Unban a user from the server

| Option | Type | Required | What it does |
|---|---|---|---|
| `userid` | Text | Yes | The ID of the user to unban |
| `reason` | Text | No | The reason for the unban |

## /warn

Warn users or manage warning settings

### /warn user

Warn a user

| Option | Type | Required | What it does |
|---|---|---|---|
| `target` | User | Yes | User to warn |
| `reason` | Text | Yes | Reason for warning |

### /warn config

Configure warning system

| Option | Type | Required | What it does |
|---|---|---|---|
| `threshold` | Number | No | Warnings until action |
| `action` | Text | No | Action at threshold |

### /warn view

View warnings for a user

| Option | Type | Required | What it does |
|---|---|---|---|
| `target` | User | Yes | User to check |

### /warn clear

Clear all warnings for a user

| Option | Type | Required | What it does |
|---|---|---|---|
| `target` | User | Yes | User to clear |

## Right-click commands

- **Mod History**: right-click a user → **Apps** → **Mod History**.

