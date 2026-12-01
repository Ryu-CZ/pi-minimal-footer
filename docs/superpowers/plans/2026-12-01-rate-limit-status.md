# Rate-limit status Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show a temporary `rate limited · retry in Ns` status while Pi likely waits after a 429.

**Architecture:** A small module `extensions/lib/rate-limit-status.ts` parses `retry-after` and runs the countdown. `extensions/index.ts` feeds it from Pi events. The text goes out through `ctx.ui.setStatus`, so the existing status area shows it.

**Tech Stack:** TypeScript loaded directly by Pi, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-01-rate-limit-status-design.md`

## Global Constraints

- One-line footer; no new settings, no new footer field.
- Status key: `minfooter-rate-limit`. Text: `rate limited · retry in Ns`, or `rate limited` without a delay.
- Never imply the subscription quota is used up.
- Existing tests emit `after_provider_response` with no `status`; that must keep working.

## Review Focus

- `retry-after` as an HTTP date in the past or an invalid string: show plain `rate limited`, no countdown.
- `retry-after: 0`: show plain `rate limited`, cleared by the next event.
- Very long delay (e.g. 86400): cap shown seconds at 3600, still cleared by `agent_settled`.
- Header name in any letter case (`Retry-After`).
- Two 429s in a row: one timer only, no leaked interval after shutdown.

---

### Task 1: Retry-after parsing

**Files:**
- Create: `extensions/lib/rate-limit-status.ts`
- Test: `tests/rate-limit-status.test.mjs`

**Interfaces:**
- Produces: `parseRetryAfterSeconds(headers: Record<string, string>, now?: number): number | undefined` — whole seconds ≥ 1, capped at 3600; `undefined` when missing, invalid, zero, or in the past.

- [ ] **Step 1: Write failing tests** for: `"20"` → 20; `"Retry-After": "7"` (mixed case) → 7; HTTP date 30s after `now` → 30; past date → undefined; `"abc"` → undefined; `"0"` → undefined; `"86400"` → 3600.
- [ ] **Step 2: Run** `node --test tests/rate-limit-status.test.mjs`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `parseRetryAfterSeconds`. Look up the header case-insensitively; digits-only means seconds, otherwise try `Date.parse`; round up.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `Parse retry-after for rate-limit status`.

### Task 2: Countdown controller

**Files:**
- Modify: `extensions/lib/rate-limit-status.ts`
- Test: `tests/rate-limit-status.test.mjs`

**Interfaces:**
- Consumes: `parseRetryAfterSeconds`.
- Produces: `createRateLimitStatus(setStatus: (text: string | undefined) => void): { limited(headers: Record<string, string>): void; clear(): void }`. `limited` sets the status immediately and replaces any running timer; with a delay it ticks every 1000 ms and clears at zero. `clear` stops the timer and calls `setStatus(undefined)` only if a status is shown.

- [ ] **Step 1: Write failing tests** using `t.mock.timers` (`setInterval`): `limited({"retry-after":"3"})` sets `rate limited · retry in 3s`, then 2s, 1s, then `undefined` after 3 ticks; `limited({})` sets `rate limited` and starts no timer; a second `limited` leaves one timer; `clear()` stops ticking and clears once; `clear()` with nothing shown makes no call.
- [ ] **Step 2: Run** the test file. Expected: FAIL.
- [ ] **Step 3: Implement** `createRateLimitStatus`. Use `setInterval`; call `.unref?.()` on the timer.
- [ ] **Step 4: Run** the test file. Expected: PASS.
- [ ] **Step 5: Commit** `Add rate-limit status countdown`.

### Task 3: Wire into the footer

**Files:**
- Modify: `extensions/index.ts` (handlers around lines 337–362)
- Modify: `tests/helpers/footer-fixture.mjs` (add `setStatus(key, text)` to the fake `ui`, recording calls in a `statuses` map)
- Test: `tests/rate-limit-status.test.mjs`

**Interfaces:**
- Consumes: `createRateLimitStatus`; Pi `ctx.ui.setStatus(key, text | undefined)`.

- [ ] **Step 1: Write failing integration tests** with the fixture and `emit`: `after_provider_response` with `status: 429` and `retry-after: "20"` sets key `minfooter-rate-limit` to `rate limited · retry in 20s`; `status: 200` clears it; `agent_settled` clears it; `session_shutdown` clears it and leaves no active timer; an event with no `status` does not set anything; `status: 500` does not set anything.
- [ ] **Step 2: Run** the test file. Expected: FAIL.
- [ ] **Step 3: Implement** in `index.ts`: create the controller lazily from `currentCtx.ui.setStatus` with the key above; in `after_provider_response` call `limited(event.headers)` for 429, `clear()` for any status below 400, and keep the existing usage-header call; call `clear()` in `agent_settled` and `session_shutdown`.
- [ ] **Step 4: Run** `npm test && npm run check`. Expected: all pass, no type errors.
- [ ] **Step 5: Commit** `Show temporary rate-limit status`.

### Task 4: Docs

**Files:**
- Modify: `README.md`, `CHANGELOG.md` (Unreleased → Added), `VISION.md` (move the rate-limit bullet from "Potential ideas" to a short implemented description, add `rate-limit-status.ts` to the code map)

- [ ] **Step 1:** Update the three files in plain, short English; say the countdown is an estimate and a rate limit is not quota exhaustion.
- [ ] **Step 2: Run** `npm test && npm run check`. Expected: pass.
- [ ] **Step 3: Commit** `Document rate-limit status`.
