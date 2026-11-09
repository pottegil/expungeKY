# Find out what your charge is — variables

Afterpattern stores answers in variables with machine names (`___ivn_N`). The app's own `display_map` gives the author's human-readable name. Shortcut conditions (`___shortcut_*`) are expressions over these variables.

| variable | author's name | type | screen | label (truncated) |
|---|---|---|---|---|
| `___ivn_f533552684584d05ae2f40f2f6836f10` | Felony? is true | acknowledgement | S01 |  |

## Shortcut condition definitions

| shortcut | meaning |
|---|---|
| `___shortcut_f533552684584d05ae2f40f2f6836f10_false` | NOT `___ivn_f533552684584d05ae2f40f2f6836f10` (Felony? is true) |

## Full display_map (as served by the app)

```json
{
 "Now": "Now",
 "Today": "Today",
 "ip_address": "IP address",
 "cl_session_id": "session_id",
 "Portal_group_id": "Portal_group_id",
 "Portal_client_id": "Portal_client_id",
 "___ivn_f533552684584d05ae2f40f2f6836f10": "Felony? is true",
 "___shortcut_f533552684584d05ae2f40f2f6836f10_false": "Felony? is false"
}
```