/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export function shouldPlay({ soundName, eventTimestamp, now, lastPlayedAt, settings }: {
    soundName: string;
    /** ms epoch of the message/event, NaN if unknown */
    eventTimestamp: number;
    /** ms epoch */
    now: number;
    /** ms epoch, 0 if never */
    lastPlayedAt: number;
    settings: { backlogAgeSec: number; burstWindowMs: number; allowlist: string[]; };
}): { play: boolean; reason: "allowlisted" | "backlog" | "burst" | "ok"; } {
    if (settings.allowlist.includes(soundName)) return { play: true, reason: "allowlisted" };

    // An unknown (NaN) timestamp never compares as older, so it falls through to the burst rule only.
    if (now - eventTimestamp > settings.backlogAgeSec * 1000) return { play: false, reason: "backlog" };

    // A negative gap means the system clock was set back; without the check that would mute everything until it caught up.
    const sinceLast = now - lastPlayedAt;
    if (sinceLast >= 0 && sinceLast < settings.burstWindowMs) return { play: false, reason: "burst" };

    return { play: true, reason: "ok" };
}
