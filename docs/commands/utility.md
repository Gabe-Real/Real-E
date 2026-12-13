# Utility

Roles, welcome messages, conversions, info, emoji tools, bot profiles, status and more.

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

## /convert

Convert units, money, colours, number bases and Minecraft amounts. Each category is its own subcommand. Start typing in `from` and `to` to search that category's units (names, symbols and things like "pound" or "mph" all work). Press **🔄 Swap** on the reply to convert the other way.

{% hint style="info" %}
Results are rounded to 6 significant figures. Currency uses the European Central Bank's daily rates (via Frankfurter), updated once a working day.
{% endhint %}

### /convert length

Length: Metres, feet, miles, inches, light years...

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert mass

Mass: Kilograms, pounds, stone, ounces...

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert temperature

Temperature: Celsius, Fahrenheit, kelvin

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert volume

Volume: Litres, gallons, pints, cups...

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert speed

Speed: km/h, mph, m/s, knots

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert area

Area: Square metres, acres, hectares...

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert time

Time: Seconds, hours, days, years...

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert data

Data: Bytes, KB, MB, GiB, bits...

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert angle

Angle: Degrees, radians, gradians, turns

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert energy

Energy: Joules, calories, kWh, BTU...

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert pressure

Pressure: PSI, bar, atmospheres, pascals...

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert power

Power: Watts, kilowatts, horsepower...

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert frequency

Frequency: Hertz, MHz, GHz, rpm

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert fuel

Fuel economy: mpg (US/UK), L/100km, km/L

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert currency

Currency: Live exchange rates (GBP, USD, EUR...)

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Number | Yes | How much to convert |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert colour

Colour: Hex, RGB, HSL, CMYK

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Text | Yes | The colour, e.g. #ff8800, f80, 255 136 0 or 32 100 50 |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert base

Number base: Binary, octal, decimal, hex, base 36

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Text | Yes | The number, e.g. 101101, ff or 255 |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |

### /convert minecraft

Minecraft: Overworld ↔ Nether coords, items ↔ stacks ↔ shulkers

| Option | Type | Required | What it does |
|---|---|---|---|
| `amount` | Text | Yes | Items (e.g. 5000) or coordinates (e.g. 800 -1200 or 800 64 -1200) |
| `from` | Text | Yes | Convert from (start typing to search) |
| `to` | Text | Yes | Convert to (start typing to search) |
| `stack_size` | Whole number | No | Items per stack (default 64). Choices: 64 (most items), 16 (ender pearls, eggs, signs...), 1 (tools, armour...) |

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

## /info

Info about Real-E, its docs and rules, this server, a role or a channel. For info about a person, use `/user`.

### /info bot

Real-E's version, uptime, servers and ping

### /info developer

Who makes Real-E

### /info docs

Links to the Real-E docs

### /info privacy

What Real-E keeps about you

### /info terms

The rules for using Real-E

### /info staff

Who's on the Real-E staff team

### /info invite

How to get Real-E in your server

### /info server

Info about this server

### /info role

Info about a role

| Option | Type | Required | What it does |
|---|---|---|---|
| `role` | Role | Yes | The role |

### /info channel

Info about a channel (this one if you leave it empty)

| Option | Type | Required | What it does |
|---|---|---|---|
| `channel` | Channel | No | The channel |

## /lookup

Look things up without leaving Discord: words, Wikipedia, Minecraft mods, GitHub and the Minecraft Wiki. Start typing in `query` to get suggestions for Wikipedia, Modrinth, CurseForge and the Minecraft Wiki. If nothing is found, only you see the message.

{% hint style="info" %}
`/lookup curseforge` only shows up when `CURSEFORGE_API_KEY` is set in `.env`. GitHub allows 60 lookups an hour without a token; set `GITHUB_TOKEN` to raise that.
{% endhint %}

### /lookup thesaurus

Get 3 synonyms and antonyms for a word

| Option | Type | Required | What it does |
|---|---|---|---|
| `query` | Text | Yes | The word to search for |

### /lookup definition

Look up the definition of a word

| Option | Type | Required | What it does |
|---|---|---|---|
| `query` | Text | Yes | The word you're looking for |

### /lookup wikipedia

A short summary of a Wikipedia article

| Option | Type | Required | What it does |
|---|---|---|---|
| `query` | Text | Yes | What to look up (start typing for suggestions) |

### /lookup modrinth

A mod, modpack, plugin or resource pack on Modrinth

| Option | Type | Required | What it does |
|---|---|---|---|
| `query` | Text | Yes | The project name (start typing for suggestions) |

### /lookup curseforge

A Minecraft mod on CurseForge

| Option | Type | Required | What it does |
|---|---|---|---|
| `query` | Text | Yes | The mod name (start typing for suggestions) |

### /lookup github

A GitHub repository or user

| Option | Type | Required | What it does |
|---|---|---|---|
| `query` | Text | Yes | owner/repo, a github.com link, or a username |

### /lookup mcwiki

Search the Minecraft Wiki

| Option | Type | Required | What it does |
|---|---|---|---|
| `query` | Text | Yes | What to look up (start typing for suggestions) |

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

