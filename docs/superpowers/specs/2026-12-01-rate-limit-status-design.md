# Temporary rate-limit status (approved)

## Why
When a provider answers 429, Pi pauses and retries. The footer shows nothing, so the pause looks like a freeze. A short temporary message explains it.

## Goals
- Show `rate limited · retry in Ns` while a 429 wait is likely in progress.
- Clear it as soon as the wait is over.

## Non-goals / anti-goals
- No new permanent footer field, no new setting.
- Never claim the subscription quota is used up. A rate limit is not a quota.
- Never leave a stale message on screen.

## Approaches
- A (chosen): `ctx.ui.setStatus` with a footer-owned key. No layout work; it shortens like other statuses and follows the "show statuses" setting.
- B (rejected): a new footer segment. More layout code for a rare message.

## Design
- On `after_provider_response` with status 429: read `retry-after` (seconds or HTTP date). Set the status. If the header is missing or invalid, show `rate limited` with no number.
- With a valid delay, update every second; clear at zero.
- Also clear on: a later non-error response, `agent_settled`, `session_shutdown`.
- Pi does not tell extensions whether or when it retries, so the countdown is an estimate.

## Left to the builder
Exact cap for very long delays, timer cleanup, tests using the existing fixture.
