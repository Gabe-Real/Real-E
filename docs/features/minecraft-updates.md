---
description: Minecraft update posts, Modrinth mod updates, patch notes and server status.
---

# Minecraft Updates

Real-E can post every new Minecraft: Java Edition release and snapshot in your server as soon as Mojang publishes the patch notes, and post new versions of the Modrinth mods your community uses.

## Minecraft updates

Set it up with `/mcalerts setup`:

1. Pick the **channel** to post in.
2. Optionally pick a **role** to ping, and write a **message** to go above each post. The message can use `{title}`, `{version}`, `{type}` (release or snapshot) and `{url}`.
3. Choose whether to include **snapshots** (snapshots, pre-releases and release candidates). This is on by default.

Each post shows the patch notes in a green box, cut down to fit, with a **Read more...** button for the full notes. Real-E also:

- starts a **thread** on each post so people can talk about it (turn off with `thread: False`)
- **publishes** the post to following servers if the channel is an announcement channel (turn off with `publish: False`)

Use `/mcalerts preview` to see what a post looks like without pinging anyone, and `/mcalerts status` to check the settings.

{% hint style="info" %}
Real-E checks Mojang's patch notes every 2 minutes. Only updates that come out after you set it up are posted, and never more than 3 at once, so your channel never gets flooded.
{% endhint %}

## Modrinth mod updates

Follow a project with `/mcalerts mod add` and start typing its name. New versions are posted with the changelog, supported loaders and Minecraft versions, and buttons to view or download it. Each project can have its own channel, role and message (`{project}`, `{version}`, `{url}`). A server can follow up to 25 projects.

Projects are checked every 15 minutes. See what's followed with `/mcalerts mod list`, and stop with `/mcalerts mod remove`.

## Patch notes and server status

Anyone can use these:

- `/patchnotes` shows the notes for any version (the newest if you leave it empty).
- `/mcstatus` checks if a server is online, its version, MOTD and who's playing. Add `edition: Bedrock` for Bedrock servers.
