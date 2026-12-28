/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

import { shouldPlay } from "./shouldPlay";

const settings = definePluginSettings({
    backlogAgeSec: {
        type: OptionType.SLIDER,
        description: "Drop the sound for messages older than this many seconds",
        markers: [10, 30, 60, 120, 300, 600],
        default: 60,
        stickToMarkers: false
    },
    burstWindowMs: {
        type: OptionType.SLIDER,
        description: "Play at most one notification sound per this many milliseconds (0 turns this off)",
        markers: [0, 500, 1000, 1500, 3000, 5000],
        default: 1500,
        stickToMarkers: false
    },
    allowlist: {
        type: OptionType.STRING,
        description: "Sounds that are never dropped, separated by commas",
        default: "user_join, user_leave, user_moved, disconnect, call_calling, call_ringing, mute, unmute, deafen, undeafen"
    }
});

interface Message {
    /** Date on a message record, ISO string on a raw gateway message */
    timestamp: Date | string;
}

let lastPlayedAt = 0;

export default definePlugin({
    name: "NotificationBurstGuard",
    description: "Drops notification sounds for messages that arrived while the machine was asleep",
    tags: ["Notifications"],
    authors: [{ name: "Akash", id: 0n }],
    settings,

    patches: [
        // Covers the web sound and the native NOTIFICATIONS_SEND_NOTIFICATION sound: both read options.sound
        {
            find: "showNotification:async function(",
            replacement: {
                match: /showNotification:async function\(\i,\i,\i,\i,(\i)\)\{/,
                replace: "$&$1=$self.filterSound($1);"
            }
        },
        // MESSAGE_CREATE plays the sound directly for the selected channel and when desktop notifications are off
        {
            find: '"discord_dismissed_notification_shown"',
            replacement: {
                match: /(?<=message:(\i),optimistic:.{0,2000}?&&)(?=\i\.\i\.playNotificationSound\((\i|"\w+"),)/g,
                replace: "$self.allowSound($2,$1)&&"
            }
        }
    ],

    allowSound(soundName: string, message?: Message) {
        const now = Date.now();
        const { play } = shouldPlay({
            soundName,
            // Non-message notifications carry no event time: leave it unknown (burst rule only) rather than guess one.
            eventTimestamp: message ? new Date(message.timestamp).getTime() : NaN,
            now,
            lastPlayedAt,
            settings: {
                backlogAgeSec: settings.store.backlogAgeSec,
                burstWindowMs: settings.store.burstWindowMs,
                allowlist: settings.store.allowlist.split(",").map(name => name.trim())
            }
        });
        if (play) lastPlayedAt = now;
        return play;
    },

    filterSound<T extends { sound?: string; messageRecord?: Message; }>(options: T): T {
        return options.sound == null || this.allowSound(options.sound, options.messageRecord)
            ? options
            : { ...options, sound: undefined };
    }
});
