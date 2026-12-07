# Utility

Roles, welcome messages, emoji tools, bot profiles, status and more.

## /bansync

Manage ban sync networks (Bot Owner only)

### /bansync create

Create a new ban sync network

| Option | Type | Required | What it does |
|---|---|---|---|
| `name` | Text | Yes | Network name |

### /bansync addserver

Add a server to a network

| Option | Type | Required | What it does |
|---|---|---|---|
| `networkid` | Text | Yes | Network ID |
| `guildid` | Text | Yes | Guild ID to add |
| `logchannel` | Text | No | Log channel ID in that guild (optional) |

### /bansync removeserver

Remove a server from a network

| Option | Type | Required | What it does |
|---|---|---|---|
| `networkid` | Text | Yes | Network ID |
| `guildid` | Text | Yes | Guild ID to remove |

### /bansync list

List all networks or servers in a network

| Option | Type | Required | What it does |
|---|---|---|---|
| `networkid` | Text | No | Network ID (optional, lists servers in network) |

### /bansync delete

Delete a ban sync network entirely

| Option | Type | Required | What it does |
|---|---|---|---|
| `networkid` | Text | Yes | Network ID |

### /bansync setlog

Set or update the log channel for a guild in a network

| Option | Type | Required | What it does |
|---|---|---|---|
| `networkid` | Text | Yes | Network ID |
| `guildid` | Text | Yes | Guild ID |
| `logchannel` | Text | Yes | New log channel ID |

## /botprofile

Give the bot its own look in this server

### /botprofile avatar

Set the bot's profile picture for this server only

| Option | Type | Required | What it does |
|---|---|---|---|
| `image` | File | Yes | PNG, JPG, GIF or WEBP (GIFs animate) |

### /botprofile banner

Set the bot's profile banner for this server only

| Option | Type | Required | What it does |
|---|---|---|---|
| `image` | File | Yes | Ideally 680×240 or larger, same ratio |

### /botprofile bio

Set the bot's "About Me" for this server only

| Option | Type | Required | What it does |
|---|---|---|---|
| `text` | Text | Yes | Up to 190 characters |

### /botprofile nickname

Set the bot's display name in this server

| Option | Type | Required | What it does |
|---|---|---|---|
| `name` | Text | No | Leave empty to go back to the normal name |

### /botprofile reset

Go back to the bot's normal look in this server

| Option | Type | Required | What it does |
|---|---|---|---|
| `what` | Text | No | What to reset (default: everything) |

### /botprofile view

See how the bot currently looks in this server

_No options._

## /context

Get the context of a message.

| Option | Type | Required | What it does |
|---|---|---|---|
| `channel` | Channel | Yes | The channel to get the context of |
| `message_id` | Text | Yes | The message_id to get the context of |

## /emoji

Emoji tools

### /emoji info

An emoji's ID, code and AutoMod keyword

| Option | Type | Required | What it does |
|---|---|---|---|
| `emoji` | Text | Yes | Paste one or more emojis, or a custom emoji's ID |
| `public` | True/False | No | Show the result to everyone? (default: only you) |

### /emoji get

Download an emoji as PNG, WEBP, JPG or GIF

| Option | Type | Required | What it does |
|---|---|---|---|
| `emoji` | Text | Yes | Paste one or more emojis, or a custom emoji's ID |
| `public` | True/False | No | Show the result to everyone? (default: only you) |

### /emoji steal

Add an emoji from another server to this one

| Option | Type | Required | What it does |
|---|---|---|---|
| `emoji` | Text | Yes | Paste the custom emoji, or its ID |
| `name` | Text | No | Name for it here (default: its current name) |

## /image

Image commands to customise pictures.

### /image blue

Get a nice blue version overlay on an avatar.

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | The user to create the avatar for. |

### /image blurple

Get a nice blurple overlay on an avatar.

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | The user to create the avatar for. |

### /image green

Get a nice green overlay on an avatar.

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | The user to create the avatar for. |

### /image red

Get a nice red overlay on an avatar.

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | The user to create the avatar for. |

### /image greyscale

Greyscale an image.

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | The user to create the avatar for. |

### /image invert

Invert the colours of an image.

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | The user to create the avatar for. |

### /image invertgreyscale

Invert the greyscale of an image.

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | The user to create the avatar for. |

### /image sepia

Get a nice sepia overlay on an avatar

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | The user to create the avatar for. |

## /lookup

Various lookup utilities (thesaurus, definitions, steam ect...)

### /lookup thesaurus

Get 3 synonyms and antonyms for a word.

| Option | Type | Required | What it does |
|---|---|---|---|
| `query` | Text | Yes | The word to search for. |

### /lookup definition

Look up the definition of a word.

| Option | Type | Required | What it does |
|---|---|---|---|
| `query` | Text | Yes | The word you're looking for. |

## /move

Move members between voice channels.

### /move user

Move a single user to another voice channel

| Option | Type | Required | What it does |
|---|---|---|---|
| `target` | User | Yes | User to move |
| `channel` | Text | Yes | Channel ID to move the user to |

### /move all

Move everyone from one VC to another

| Option | Type | Required | What it does |
|---|---|---|---|
| `from` | Text | Yes | Channel ID of the current voice channel |
| `to` | Text | Yes | Channel ID of the new voice channel |

## /privacy

What Real-E stores about you, and how to get it deleted

_No options._

## /reactionroles

Manage reaction role messages

### /reactionroles create

Create a reaction role message

| Option | Type | Required | What it does |
|---|---|---|---|
| `channel` | Channel | Yes | Target channel |
| `title` | Text | Yes | Title of the message |
| `json` | Text | Yes | JSON of roles/buttons |

### /reactionroles delete

Delete a reaction role message

| Option | Type | Required | What it does |
|---|---|---|---|
| `message_id` | Text | Yes | Message ID to delete |

### /reactionroles how-to

How to reaction roles

_No options._

## /replyping

Stop people reply pinging certain members

### /replyping add

Add a user to the protected list

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | User to protect |
| `timeout` | Number | No | Timeout in minutes (default 10, not used while stacking is on) |

### /replyping remove

Remove a user from the protected list

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | User to remove |

### /replyping list

List all protected users

_No options._

### /replyping stacking

Give each reply ping a longer timeout (leave everything empty to see the settings)

| Option | Type | Required | What it does |
|---|---|---|---|
| `enabled` | True/False | No | Turn stacking timeouts on or off |
| `steps` | Text | No | Timeouts in order, e.g. 1m, 2m, 15m, 1h, 1d, 1w |
| `reset` | Text | No | Start again after this long without a reply ping, e.g. 1d, 30d, 1y |
| `default-steps` | True/False | No | Put the steps back to 1m, 2m, 15m, 1h, 1d, 1w |

### /replyping strikes

See how many times someone has reply pinged, or reset it

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | User to check |
| `clear` | True/False | No | Reset their count back to 0 |

### /replyping exempt-role

Manage exempt roles

| Option | Type | Required | What it does |
|---|---|---|---|
| `action` | Text | Yes | Add or remove role |
| `role` | Role | Yes | Role to exempt |

### /replyping exempt-channel

Manage exempt channels

| Option | Type | Required | What it does |
|---|---|---|---|
| `action` | Text | Yes | Add or remove channel |
| `channel` | Channel | Yes | Channel to exempt |

### /replyping exemptions

List all exempt roles and channels

_No options._

## /roles

Manage roles

### /roles create

Create a new role

| Option | Type | Required | What it does |
|---|---|---|---|
| `name` | Text | Yes | Role name |
| `color` | Text | No | Hex color code or color name |
| `mentionable` | True/False | No | Make role mentionable |
| `hoist` | True/False | No | Show role separately |

### /roles delete

Delete a role

| Option | Type | Required | What it does |
|---|---|---|---|
| `role` | Role | Yes | Role to delete |

### /roles edit

Edit a role

| Option | Type | Required | What it does |
|---|---|---|---|
| `role` | Role | Yes | Role to edit |
| `name` | Text | No | New role name |
| `color` | Text | No | New color |
| `mentionable` | True/False | No | Set mentionable |
| `hoist` | True/False | No | Set hoist |

### /roles all

Give role to everyone

| Option | Type | Required | What it does |
|---|---|---|---|
| `role` | Role | Yes | Role to assign |

### /roles nuke

Remove role from everyone

| Option | Type | Required | What it does |
|---|---|---|---|
| `role` | Role | Yes | Role to remove |

### /roles grant

Grant a role to a user

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | User to give the role to |
| `primary_role` | Role | Yes | Role to grant |
| `secondary_role` | Role | No | Secondary role to grant |
| `tertiary_role` | Role | No | Tertiary role to grant |

### /roles revoke

Revoke a role from a user

| Option | Type | Required | What it does |
|---|---|---|---|
| `user` | User | Yes | User to remove the role from |
| `role` | Role | Yes | Role to revoke |
| `secondary_role` | Role | No | Secondary role to revoke |
| `tertiary_role` | Role | No | Tertiary role to revoke |

## /source

Get a jump link to a message in a specified channel.

| Option | Type | Required | What it does |
|---|---|---|---|
| `channel` | Channel | Yes | The channel the message is in |
| `message_id` | Text | Yes | The ID of the message |

## /status

Check how Discord and Real-E are running

### /status discord

Ping to Discord, with a 30 minute chart

_No options._

### /status reale

Real-E's database speed, memory, CPU and uptime

_No options._

## /sticker

Sticker tools

### /sticker info

A sticker's ID, name, format and more

| Option | Type | Required | What it does |
|---|---|---|---|
| `sticker` | Text | Yes | Link to a message with the sticker (right-click → Copy Message Link), or a sticker ID |
| `public` | True/False | No | Show the result to everyone? (default: only you) |

### /sticker get

Download a sticker

| Option | Type | Required | What it does |
|---|---|---|---|
| `sticker` | Text | Yes | Link to a message with the sticker (right-click → Copy Message Link), or a sticker ID |
| `public` | True/False | No | Show the result to everyone? (default: only you) |

### /sticker steal

Add a sticker from another server to this one

| Option | Type | Required | What it does |
|---|---|---|---|
| `sticker` | Text | Yes | Link to a message with the sticker (right-click → Copy Message Link), or a sticker ID |

## /welcome

Configure the welcome message system

### /welcome join

Set welcome channel and message

| Option | Type | Required | What it does |
|---|---|---|---|
| `channel` | Channel | Yes | Where to send welcome messages |
| `message` | Text | Yes | Welcome message. Use {user}, {id}, or {mention} for tagging. |

### /welcome enable

Enable welcome/leave messages

| Option | Type | Required | What it does |
|---|---|---|---|
| `type` | Text | Yes | Which type of messages to enable |

### /welcome disable

Disable welcome/leave messages

| Option | Type | Required | What it does |
|---|---|---|---|
| `type` | Text | Yes | Which type of messages to disable |

### /welcome nuke

Delete welcome config entirely

_No options._

### /welcome leave

Set the leave channel and message

| Option | Type | Required | What it does |
|---|---|---|---|
| `channel` | Channel | Yes | Where to send welcome messages |
| `message` | Text | Yes | Leave message. Use {user}, {id}, or {mention} for tagging. |

## Right-click commands

- **Emoji & Sticker Info**: right-click a message → **Apps** → **Emoji & Sticker Info**.

