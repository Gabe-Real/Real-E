# Minecraft Log Parser

Post a Minecraft log in a watched channel and Real-E replies with what went wrong, in plain English, and how to fix it.

## What it reads

- **Files:** `latest.log`, crash reports, `.txt` and `.log.gz`
- **Paste links:** mclo.gs, pastebin, gist and more

## What it tells you

- Loader, Minecraft version, Java version, mods and system info
- Problems it spotted, with what they mean and how to fix them
- A one-click **Upload to mclo.gs** button

## Setting it up

- **`/logparser channel add`**: watch a channel. Forum channels work too, and every post inside gets checked.
- **`/logparser channel remove`** and **`/logparser channel list`** to manage them.
- **Anywhere else:** right-click a message → **Apps** → **Parse Minecraft Log**. Only you see the result.

You need **Manage Server** to change watched channels.

## What it supports

| | Loader & version | Mods / plugins | Problem checks |
|---|---|---|---|
| Fabric | Yes | latest.log and crash reports | Incompatible mods (with a suggested fix), missing APIs, entrypoint errors |
| Quilt | Yes | Mod table | Unknown files in the mods folder |
| Forge | Yes | Crash report table, scanned jars | Missing dependencies, mods that failed to load, non-Forge jars |
| NeoForge | Yes | Mod list, crash report table | Missing dependencies, Fabric mods, mods that failed to load |
| Paper / Spigot / Bukkit / Folia / Velocity / BungeeCord | Yes | Plugins | Missing plugins, plugin errors, version compatibility |

Every log is also checked for: wrong Java version, mixin failures, missing classes or methods, duplicate mods, server watchdog crashes, player IPs in the log, piracy, and problem launchers like PolyMC and TLauncher.

{% hint style="info" %}
Logs are never saved. They're held in memory for a few hours so the mclo.gs button works, then forgotten.
{% endhint %}

Ported from my Kotlin bot [Cozy-crashes](https://github.com/Gabe-Real/Cozy-crashes), which was based on [QuiltMC/cozy-discord](https://github.com/QuiltMC/cozy-discord). Want to add your own check? See [Adding a log parser check](../development/log-parser-checks.md).
