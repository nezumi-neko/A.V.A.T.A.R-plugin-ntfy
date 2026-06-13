# ntfy Plugin — A.V.A.T.A.R

![ntfy](../../core/plugins/ntfy/assets/images/ntfy.png =100x*)

Sends **push notifications** to iPhone and any device via [ntfy.sh](https://ntfy.sh), even when the WebClient page is closed or the iPhone is outside the local network.

---

## Installation

**1. Install the ntfy app on iPhone**
App Store → search **ntfy** (free, by Philipp Heckel)

**2. Subscribe to the topic**
In the ntfy app → tap **+** → enter the topic: `MON-TOPIC-AVATAR` → **Subscribe**

**3. Copy the plugin**

```
<AVATAR>/resources/app/core/plugins/ntfy/
```

**4. Restart Avatar**

---

## `ntfy.prop` Configuration

```json
{
    "server":          "https://ntfy.sh",
    "topic":           "MON-TOPIC-AVATAR",
    "token":           "",
    "skipWhenPresent": true,
    "phoneLabel":      "EXAMPLE-Iphone de David",

    "speakHook": {
        "enabled":    true,
        "keywords":   ["Attention", "Alerte", "Avertissement", "Warning", "Alert", "Erreur"],
        "tone":       "alert",
        "title":      "Avatar",
        "phoneLabel": "EXAMPLE-Iphone de David"
    }
}
```

---

## ntfy.sh Account

### Free version (no account required)

ntfy.sh works **without an account** for basic use:
- Public topics accessible by anyone
- Limit: **250 messages/day** per topic
- No message encryption
- Anyone who knows your topic name can send messages

→ Sufficient for home use with a unique topic name.

---

### Creating an account (optional but recommended)

An account allows you to:
- Protect your topic with an **authentication token**
- Increase sending limits
- Access **private topics** (only accessible with the token)

**Steps:**

1. Go to [ntfy.sh](https://ntfy.sh) → click **"Sign up"**
2. Enter an email and password
3. Once logged in, go to **Account** → **Access tokens**
4. Click **"Create token"** → copy the generated token

**Configure the token in `ntfy.prop`:**
```json
"token": "tk_your_token_here"
```

**In the iPhone ntfy app:**
- Settings → **Accounts** → **+ Add account**
- Server: `https://ntfy.sh`
- Enter your username and password

---

## Voice commands

| Command | Effect |
|---|---|
| *"Sarah, test notification"* or *"Sarah, test ntfy"* | Sends a test notification to iPhone |
| *"Sarah, send a notification"* | Sends the following text as a notification |
| *"Sarah, notify me of the meal"* | Sends "the meal" as a notification |

---

## Automatic triggering via Speak Hook

When `speakHook.enabled = true`, **all Avatar speaks** are automatically intercepted. If the message starts with one of the configured keywords, a push notification is sent in parallel — without modifying any other plugin.

### Default keywords

```
Attention / Alerte / Avertissement / Warning / Alert / Erreur
```

### Example

> Avatar says: *"Attention ! La batterie est faible : 15 pourcent."*
> → Push notification received on iPhone automatically ✅

To add a keyword, edit `speakHook.keywords` in `ntfy.prop`.

---

## Triggering from another plugin (optional)

```js
// Simple notification
Avatar.trigger('ntfy', {
    message: 'Dinner is ready'
});

// Full notification
Avatar.trigger('ntfy', {
    message:    'Smoke detector triggered!',
    title:      'Alarm',
    tone:       'alert',
    phoneLabel: 'Iphone de David'
});
```

### Priorities by tone

| Tone | Priority | iPhone behavior |
|---|---|---|
| `alert` / `error` | 5 — Urgent | Vibrates + sound even in silent mode |
| `warning` | 4 — High | Loud sound |
| `info` / `success` | 3 — Default | Normal notification |
| (none) | 3 — Default | Normal notification |

---

## phoneDetect Plugin — Optional

The **phoneDetect plugin is optional**. The behavior depends on the configuration:

| Situation | Behavior |
|---|---|
| phoneDetect **not installed** | All notifications are sent |
| phoneDetect installed + `skipWhenPresent: false` | All notifications are sent |
| phoneDetect installed + `skipWhenPresent: true` | Notification only if iPhone is off the Wi-Fi network |

The `phoneLabel` must exactly match the `label` configured in `phoneDetect.prop`.

---

## Network presence (skipWhenPresent)

If `skipWhenPresent: true` and the **phoneDetect** plugin is installed:
- iPhone **on Wi-Fi** → notification skipped (WebClient can vocalize)
- iPhone **away / on 4G** → push notification sent

To always send the notification: `"skipWhenPresent": false`

---

## Quick test

From a browser, go to:
```
https://ntfy.sh/MON-TOPIC-AVATAR
```
Click **"Send test notification"** → notification received on iPhone ✅

---

Created for A.V.A.T.A.R by: **Nezumi**

<br><br>
