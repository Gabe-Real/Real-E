# Minecraft

Minecraft update posts, Modrinth mod updates, patch notes and server status.

## /mcalerts

Post new Minecraft: Java Edition releases and snapshots in a channel, and follow Modrinth projects. You need **Manage Server**.

{% hint style="info" %}
Update posts come from Mojang's own patch notes (checked every 2 minutes). Modrinth projects are checked every 15 minutes. Only updates released after you set it up are posted, and never more than 3 at once.
{% endhint %}

### /mcalerts setup

Post new Minecraft releases and snapshots in a channel

| Option | Type | Required | What it does |
|---|---|---|---|
| `channel` | Channel | Yes | Where to post them |
| `role` | Role | No | Role to ping with each post |
| `message` | Text | No | Text above each post. Use {title} {version} {type} {url} |
| `snapshots` | True/False | No | Include snapshots, pre-releases and release candidates (default on) |
| `thread` | True/False | No | Start a thread on each post for discussion (default on) |
| `publish` | True/False | No | Publish posts in announcement channels to following servers (default on) |

### /mcalerts off

Stop posting Minecraft updates (followed mods keep going)

### /mcalerts status

See the current settings and followed mods

### /mcalerts preview

See what the latest update post looks like (only you see it, nobody is pinged)

### /mcalerts mod add

Post new versions of a Modrinth project

| Option | Type | Required | What it does |
|---|---|---|---|
| `project` | Text | Yes | The project (start typing to search) |
| `channel` | Channel | No | Where to post (default: the Minecraft updates channel, or this one) |
| `role` | Role | No | Role to ping with each post |
| `message` | Text | No | Text above each post. Use {project} {version} {url} |

### /mcalerts mod remove

Stop following a Modrinth project

| Option | Type | Required | What it does |
|---|---|---|---|
| `project` | Text | Yes | The project |

### /mcalerts mod list

See which Modrinth projects this server follows

## /patchnotes

Show the patch notes for any Minecraft: Java Edition version. Anyone can use it.

| Option | Type | Required | What it does |
|---|---|---|---|
| `version` | Text | No | e.g. 26.4 or 26.4-rc-1 (start typing to search) |

## /mcstatus

Check whether a Minecraft server is online, which version it runs and who's playing. Anyone can use it. The status comes from mcsrvstat.us, which refreshes each server every 5 minutes.

| Option | Type | Required | What it does |
|---|---|---|---|
| `address` | Text | Yes | Server address, e.g. play.example.com or 1.2.3.4:25565 |
| `edition` | Text | No | Java (default) or Bedrock. Choices: Java, Bedrock |
