# vencord-notification-burst-fix

A Vencord plugin that stops Discord from dumping a backlog of notification
sounds all at once after a MacBook wakes from sleep.

`NotificationBurstGuard` — planned plugin name.

## The problem

While macOS sleeps, Discord's audio graph is suspended but the client still
queues every message event. On wake the queue drains in one burst: twenty
missed DMs become twenty blips in two seconds.

This is the same class of bug `element-web` fixed in
[element-hq/element-web#33989](https://github.com/element-hq/element-web/pull/33989)
("Throttle notification sounds so a backlog doesn't play them all at once").

## Planned behaviour

1. **Backlog detector** — drop the sound when the triggering message is older
   than ~60s (configurable). This is what actually kills the post-sleep burst.
2. **Burst window** — at most one sound per ~1500ms for anything that slips
   through.
3. **Allowlist** — voice/call sounds (join, leave, ring, mute) are never
   throttled.
4. All three exposed in plugin settings.

Patched through the same `ensureAudio(){` module anchor that Vencord's own
`NotificationVolume` plugin uses.

## Status

Planned. Not written yet — gated behind other work. No code in this repository
until the build starts.

## Licence

GPL-3.0-or-later, matching Vencord.
