import assert from "node:assert/strict";
import { test } from "node:test";

import { shouldPlay } from "../NotificationBurstGuard/shouldPlay.ts";

const NOW = 1_800_000_000_000;
const decide = opts => shouldPlay({
    soundName: "message1",
    eventTimestamp: NOW,
    now: NOW,
    lastPlayedAt: 0,
    settings: { backlogAgeSec: 60, burstWindowMs: 1500, allowlist: ["user_join"] },
    ...opts
});

test("a fresh message plays", () => {
    assert.deepEqual(decide({}), { play: true, reason: "ok" });
});

test("a 5-minute-old message is dropped as backlog", () => {
    assert.deepEqual(decide({ eventTimestamp: NOW - 300_000 }), { play: false, reason: "backlog" });
});

test("two fresh messages 200ms apart play once, then drop as burst", () => {
    assert.deepEqual(decide({}), { play: true, reason: "ok" });
    assert.deepEqual(decide({ now: NOW + 200, eventTimestamp: NOW + 200, lastPlayedAt: NOW }), { play: false, reason: "burst" });
});

test("a sound plays again once the burst window has passed", () => {
    assert.deepEqual(decide({ lastPlayedAt: NOW - 1500 }), { play: true, reason: "ok" });
});

test("an allowlisted voice sound plays inside the burst window and when old", () => {
    assert.deepEqual(
        decide({ soundName: "user_join", eventTimestamp: NOW - 300_000, lastPlayedAt: NOW - 200 }),
        { play: true, reason: "allowlisted" }
    );
});

test("an unknown timestamp falls through to the burst rule only", () => {
    assert.deepEqual(decide({ eventTimestamp: NaN }), { play: true, reason: "ok" });
    assert.deepEqual(decide({ eventTimestamp: NaN, lastPlayedAt: NOW - 200 }), { play: false, reason: "burst" });
});

test("setting the system clock back does not mute sounds", () => {
    assert.deepEqual(decide({ lastPlayedAt: NOW + 3_600_000 }), { play: true, reason: "ok" });
});
