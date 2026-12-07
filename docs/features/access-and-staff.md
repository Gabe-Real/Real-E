# Access & Staff

How servers get Real-E, and the bot-wide roles used to look after it.

## Access requests

| Command | Who | What it does |
|---|---|---|
| `/request` | Anyone | Opens the request form |
| `/requests board` | Staff | Pending, Approved and Denied tabs. Click ✏️ on a request to review it. |
| `/requests panel` | Management | Posts a "Request Real-E" button in the current channel |
| `/requests allowlist` | Staff | Servers Real-E is allowed in |
| `/requests allow` | Management | Allow a server without a request, e.g. a partner |
| `/requests revoke` | Management | Remove a server's access. Real-E leaves it. |

- **Approving** adds the server to the allowlist and DMs the requester an invite that only works for their server.
- **Denying** DMs them your note. Denying something you'd already approved also revokes it.
- **Banned servers** can't request Real-E, and it leaves if they add it.
- Developers and management get a DM for every new request.

## Staff levels

These are Real-E's own roles, separate from any server's Discord roles. Each level can use everything below it.

| Level | Given by | Can use |
|---|---|---|
| **Developer** | `BOT_OWNER_IDS` in `.env` | Everything, including `/reale dev` |
| **Management** | Developers | `/reale management`, staff tools, approving and denying requests |
| **Staff** | Management | `/reale staff` look-ups, viewing requests |

## /reale actions

- **Staff:** check staff, server info, bots in a server, debug Real-E's permissions, one-use invite to a server, list servers, banned servers
- **Management:** staff command logs, ban or unban a server, allow a server, toggle staff
- **Developer:** toggle management, restart, set status and rich presence (or reset to the Christmas countdown), evaluate JavaScript, bot stats

Every `/reale` action is logged. `/reale` is hidden from members without Administrator, but staff can use it in DMs with Real-E.
