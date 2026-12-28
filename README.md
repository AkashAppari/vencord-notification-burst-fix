# vencord-notification-burst-fix

A Vencord plugin that stops Discord from dumping a backlog of notification
sounds all at once after a MacBook wakes from sleep.

The plugin is called `NotificationBurstGuard`.

## The problem

While macOS sleeps, Discord's audio graph is suspended but the client still
queues every message event. On wake the queue drains in one burst: twenty
missed DMs become twenty blips in two seconds.

This is the same class of bug `element-web` fixed in
[element-hq/element-web#33989](https://github.com/element-hq/element-web/pull/33989)
("Throttle notification sounds so a backlog doesn't play them all at once").

## What it does

1. **Backlog rule** — drops the sound when the message is older than
   `backlogAgeSec`. This is what stops the post-sleep burst. The notification
   itself still appears; only its sound is removed.
2. **Burst window** — plays at most one notification sound per `burstWindowMs`.
3. **Allowlist** — voice and call sounds (join, leave, ring, mute) are never
   dropped.

| Setting | Default | What it does |
| --- | --- | --- |
| `backlogAgeSec` | `60` | Drop the sound for messages older than this many seconds |
| `burstWindowMs` | `1500` | Minimum gap between notification sounds, in milliseconds; `0` turns it off |
| `allowlist` | voice and call sounds | Sound names that are never dropped, separated by commas |

## Requirements

Vencord built from source. A normal Vencord install cannot load userplugins.

- git, Node.js 22+, pnpm
- Your own Vencord checkout (`git clone https://github.com/Vendicated/Vencord`)

## Install

Clone this repository next to your Vencord checkout and copy the plugin folder
in. Copy the inner `NotificationBurstGuard` folder, not the whole repository:
Vencord looks for `index.ts` directly inside each `src/userplugins/` folder.

```bash
git clone https://github.com/Vendicated/Vencord
git clone https://github.com/AkashAppari/vencord-notification-burst-fix
mkdir -p Vencord/src/userplugins
cp -r vencord-notification-burst-fix/NotificationBurstGuard Vencord/src/userplugins/
cd Vencord
pnpm install --frozen-lockfile
pnpm build
```

### Discord desktop

Quit Discord completely, then run this in the Vencord checkout:

```bash
pnpm inject
```

Start Discord and enable **NotificationBurstGuard** in Settings → Vencord →
Plugins.

### Vesktop

Do the same install and `pnpm build`, but skip `pnpm inject`. Instead:

1. In Vesktop, open the Vesktop Settings category, scroll to the bottom and
   click **Open Developer Settings**.
2. Under **Vencord Location**, press **Change** and select the `dist` folder
   inside your Vencord checkout.
3. Fully close and restart Vesktop, then enable **NotificationBurstGuard** in the
   Vencord plugin settings.

To update, pull this repository, copy the folder again, run `pnpm build` and
restart.

## How it works

Two patches, both on the code that decides to notify, because the audio player
only knows a sound's name and not which message caused it:

- `showNotification` — removes `sound` from the options before Discord uses it,
  which covers both the web sound and the native macOS notification sound.
- The `MESSAGE_CREATE` handler — guards its direct `playNotificationSound` calls.

The decision itself is a pure function in
`NotificationBurstGuard/shouldPlay.ts`. Voice and call sounds do not go through
either patched path; the allowlist is a second safeguard.

Message age is measured against your computer's clock. If that clock runs ahead
by more than `backlogAgeSec`, live messages look old and lose their sound.

## Status

Written, but not yet tested in a running Discord client or on a Mac. It builds
with Vencord, and both patches match Discord's web bundle as of 28 December 2026.
Still to confirm on a real Mac: that macOS stays silent when a native
notification is sent without a sound.

## Tests

Needs Node.js 22.18 or newer, and nothing installed:

```bash
node --test test/*.test.mjs
```

## Licence

GPL-3.0-or-later, matching Vencord.
