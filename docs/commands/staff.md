# Real-E Staff Tools

Bot-wide tools for Real-E staff, management and developers.

## /reale

Real-E staff tools

### /reale staff

Staff actions

| Option | Type | Required | What it does |
|---|---|---|---|
| `action` | Text | Yes | Choose an action |
| `guild_id` | Text | No | Server (start typing its name, or paste an ID) |

### /reale management

Management actions

| Option | Type | Required | What it does |
|---|---|---|---|
| `action` | Text | Yes | Choose an action |
| `guild_id` | Text | No | Server (start typing its name, or paste an ID) |
| `user_id` | Text | No | User ID |
| `text` | Text | No | Ban reason (management) / code or status text (dev) |
| `toggle` | True/False | No | On or off |

### /reale dev

Developer actions

| Option | Type | Required | What it does |
|---|---|---|---|
| `action` | Text | Yes | Choose an action |
| `user_id` | Text | No | User ID |
| `toggle` | True/False | No | On or off |
| `text` | Text | No | Ban reason (management) / code or status text (dev) |
| `status` | Text | No | Online status |
| `activity` | Text | No | Activity type |

