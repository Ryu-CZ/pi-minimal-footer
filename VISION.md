# Vision & developer guide

## Purpose

An opinionated footer that answers three questions at a glance: where am I, what is running, and how close am I to a limit? Keep one line, avoid redundant labels, and never exceed the terminal width.

The [README](README.md) is the user manual. This document records current design and contributor guidance. Potential ideas are explicitly marked and are not implementation commitments.

## Layout contract

- Directory and Git branch form the left group, separated by ``.
- Each extension status is its own `` tab. Preserve the supplied text except for replacing line breaks and tabs with spaces; do not invent status labels, parentheses, or pipes.
- Model, context, and usage or cost form the rightmost group, separated by ` · `. Model identifies the running engine; context describes its usage; the usage bar stays anchored at the right edge.
- Powerline separators are dim in normal mode and use the thinking-level border color in compact mode. `powerlineSeparator: false` replaces them with a single space. Font availability cannot be detected reliably.
- Shorten paths by dropping parent directories first, prefixed with `…/`. Keep the current directory name intact when possible; truncate it only when it cannot fit alone. Apply path color after shortening.
- Measure terminal columns with `visibleWidth`, not string length. Preserve ANSI styling and wide-character accounting when truncating.

### Space allocation

Reserve the usage bar and model/context before allocating location and statuses. Statuses and location may shorten or disappear; on sufficiently narrow terminals, model/context can also shorten or disappear. The model field is one protected unit: an optional `provider/` prefix, the bold model id, and an optional thinking level colored by Pi's `thinking*` theme tokens are truncated together, so the field never splits into separate segments.

Lay out other fields with a two-cell usage bar first, or fewer if `maxUsageBarCells` is smaller. Grow the bar only into leftover columns, up to `maxUsageBarCells` (default ten)—never truncate another field solely to enlarge it. At extreme widths, shrink to one cell, show only the reset label, or hide usage if neither can fit. Brackets keep an empty bar's edges visible and count toward its width, but not its cell cap. When effective usage is disabled (`showUsage: false`, unless overridden by a control event), reserve no bar space and stop the usage owner before any credential lookup, request, or timer is created.

Two cells give 6.25% steps; ten give 1.25%. Fill rounds to the nearest eighth-cell step. Only the final partially filled cell uses an intermediate shade:

| Cell | Fill |
|---|---|
| `⠀` | Empty |
| `⡀` | One-eighth |
| `⣀` | Quarter |
| `⣄` | Three-eighths |
| `⣤` | Half |
| `⣦` | Five-eighths |
| `⣶` | Three-quarter |
| `⣷` | Seven-eighths |
| `⣿` | Full |

The bar and reset label have no intervening space. Reset formatting uses local clock time through 24 hours, remaining whole days/hours above 24 hours, and whole days above 10 days. Exactly 24 hours stays clock time; exactly 10 days is `↻10d0h`. Missing reset metadata leaves the bar visible without a label.

## Compact editor contract

`minFooter.compactEditor` is experimental, opt-in and defaults to `false`. `CompactEditor` overrides only Pi's protected `renderBottomBorder`; input handling, completion and full editor rendering remain inherited. Return the original border when lines are hidden below the viewport or the overlay is inactive/empty. Otherwise apply the shared formatted line with ANSI/cell-safe truncation, retaining any uncovered border columns. `embedWorkingStatus: true` retains Pi's working indicator in the top border.

Compact formatting reserves `─ ` / ` ─` edge caps and fills structural padding between groups with rules in the editor's current `borderColor`. The `·`, ``, and `` separators use the same border color; content colors remain unchanged. Spaces inside supplied text stay unchanged. At widths of four columns or fewer, render only the rule. Normal formatting retains its space padding.

The `setFooter` factory remains the lifecycle, theme and footer-data owner. Its shared `renderLine` callback supplies both presentations. Render zero footer rows only while the compact factory actually owns the editor; otherwise render the normal one-line footer. Disposal deactivates the callback so retained editor instances return their original border. Git and usage work remain owned by the footer, not by the editor.

Claim only the default editor (`getEditorComponent() === undefined`). Identity-check ownership before restoring it; never clear a competing factory. A later takeover falls back on the next footer render without reasserting ownership. Retain the compact factory across footer reinstallation to avoid redundant swaps. Off, shutdown, settings changes and external footer replacement release owned resources idempotently; disposal never calls `setFooter` recursively.

Before every owned install or restore, capture expanded `ctx.ui.getEditorText()`. After `setEditorComponent`, restore it through `setEditorText` if needed: the host's ordinary swap copies marker text without its private collapsed-paste store. Text must survive, including expanded paste contents. Collapsed pastes expand during a swap. Cursor position, undo state and input history are not transferred between editors; Pi's retained default editor may keep its own history when restored. Prefer enabling compact mode before composing a prompt. These limitations do not permit losing draft content.

## Context display contract

- Default to tokens used / context window, with an explicit `k` suffix on both values. Never deduplicate units across the slash.
- Always use kilos, including for million-token windows (`1000k`, not `1M`). Below 10k, use two significant digits where one-token resolution permits, capped at three decimal places in kilos: `0.001k`, `0.012k`, `0.11k`, `0.78k`, `0.99k`, `1.0k`, `9.0k`. At and above 10k, round to whole kilos: `10k`, `124k`, `1000k`. Zero is `0k`; rounding can promote `9.999k` to `10k`.
- `minFooter.contextAsPercentage` defaults to `false`. Opting in replaces only the numerator with percentage used to one decimal place, e.g. `24.7%/500k`. Keep context distinct from the subscription usage bar.
- Unknown token usage is `?/500k` in either mode; absent context usage is `?`. Never present unknown usage as zero.

Context colors use Pi's effective compaction trigger (`contextWindow - reserveTokens`), including exact `provider/modelId` reserve overrides and the default reserve of 16,384 tokens. The whole label is dim below 85% of that trigger, warning at 85%, and error at 92%, in either display mode—even when auto-compaction is disabled. Unknown usage or a non-positive trigger stays dim.

## Git contract

- Pi supplies the branch name. Query `git rev-list --left-right --count HEAD...@{upstream}` for `↑N` local-only and `↓N` upstream-only commits. Use local refs; no remote fetch by default.
- Query outside rendering with a one-second timeout so Git cannot block the TUI. Missing upstreams and command failures omit counts.
- Refresh on branch-change signals and footer state updates, plus every 91 seconds while the footer is active so external commits are noticed even when Pi is idle. `minFooter.gitRefreshSeconds` accepts integer seconds from 1 through 2,147,483 (Node's maximum timer delay); invalid values fall back to 91. Local-only queries permit a shorter interval than subscription usage polling without network traffic. Stop the timer on footer disposal. Ignore older query results to prevent stale counts from restarting highlights.
- Use the theme's normal text foreground while unsynced, otherwise dim. A count change pulses the whole Git section (icon, branch, and counts) bold for one second to call attention without persistent emphasis or turn-count bookkeeping; this is independent of synced/unsynced foreground color. Further changes restart the timer. Expiry requests a redraw even while idle. User submissions and tool turns do not affect the pulse. Dispose cancels the timer.
- Initial loading and working-directory changes establish an unhighlighted baseline. Zero counts hide the arrows entirely.
- `minFooter.gitFetch` (default `false`) opts into asynchronous `git fetch --quiet` on footer startup and every five minutes with ±⅛ jitter (262.5–337.5 seconds), sampled after each completed attempt. Jitter spreads network load across sessions; local divergence polling remains independent. Disable interactive credential prompts; failures are silent and retry at the next interval. `gitFetchTimeoutSeconds` accepts integer seconds from 1 through 2,147,483 (Node's maximum timer delay), default/fallback 17. Successful fetches refresh divergence. Footer disposal clears the timer and aborts an in-flight fetch; only interactive sessions with an active footer fetch.

### Dirty worktree marker

`minFooter.showGitDirty` defaults to `false`. When enabled and the Git branch is visible, append `*` directly after the branch name if Git reports staged, unstaged, or untracked changes. Ignored files do not count. Show nothing when clean or when status is unavailable. Keep the existing arrows for committed divergence: `main* ↑1` means local file changes and one unpushed commit.

[Git's own prompt](https://github.com/git/git/blob/master/contrib/completion/git-prompt.sh) uses `*` for unstaged changes and `+` for staged changes. [Starship](https://github.com/starship/starship/blob/master/src/configs/git_status.rs) uses `!`, `+`, and `?` for modified, staged, and untracked files respectively; [Oh My Zsh's default theme](https://github.com/ohmyzsh/ohmyzsh/blob/master/themes/robbyrussell.zsh-theme) uses `✗` for a dirty tree. `*` is the one-column ASCII marker here: it borrows a familiar Git cue, avoids the error connotation of `!` or `✗`, and collapses all three change types deliberately rather than copying Git's exact semantics.

Check asynchronously alongside divergence on the same refresh schedule, without fetching or taking optional Git locks. The check has a one-second timeout. Dirty-only changes do not trigger the divergence pulse. Leave counts and staged/unstaged breakdowns out of the one-line footer.

## Usage and cost priority

Show available subscription quota first; otherwise show estimated PAYG session cost as `~$0.123`; otherwise omit the field. Unpriced local models (including llama.cpp) and subscription models without quota must not show a misleading API estimate. `showUsage` and session-only usage control govern only the subscription bar and quota queries. `showCost` and session-only cost control independently govern the cost fallback. Both settings default to `true`; disabling quota display allows an eligible cost estimate, but never makes subscription-backed models eligible.

Cost reuses Pi's persisted session usage totals, including compaction, summaries and tool usage, rather than querying billing endpoints. Require positive configured model pricing and exclude subscription-backed authentication, Kimi Coding, OpenCode Go, and Qwen Token Plan providers (including CN and individual variants). MiniMax plan and PAYG credentials share provider IDs and API-key authentication; reliable classification remains unresolved, so API-key authentication alone does not suppress its cost estimate. Sum stored costs across the session like Pi's standard footer, not only the current model or post-compaction context. Refresh on footer state updates, not every render. Keep the amount whole or hide it when it cannot fit; never substitute cost merely because an available quota cannot fit.

## Subscription usage contract

Display only the selected provider's shortest applicable window unless any applicable quota is exhausted (100% used). Exhausted windows take priority; select the latest known reset among them, falling back to the shortest exhausted window when no reset is known. Unknown resets do not establish a recovery time. Subscription usage and model context usage are separate measurements.

| Provider | Selection / caveat |
|---|---|
| OpenAI Codex (`openai-codex`) | Shortest primary/secondary window; supports absolute reset timestamps and relative reset delays |
| ChatGPT (`openai`, OAuth) | Shortest primary/secondary window via the Codex usage endpoint; requires a `chatgpt_account_id`-bearing access token, so ordinary `sk-` API keys and custom OpenAI-compatible endpoints are excluded |
| Claude (`anthropic`, OAuth) | Five-hour window, or weekly fallback; ordinary API keys do not expose subscription usage |
| GitHub Copilot (`github-copilot`) | Most-used limited quota bucket; unlimited buckets hidden |
| Gemini CLI (`google-gemini-cli`) | Selected model, with Pro/Flash family fallback; needs a configured provider/model |
| MiniMax (`minimax`, `minimax-cn`) | Prefer general bucket, then active bucket, then first bucket; shortest interval/weekly window |
| Kimi Coding (`kimi-coding`) | Shortest available window; accepts used or remaining counts and week/month durations |
| OpenCode Go (`opencode-go`) | Shortest rolling/weekly/monthly window |

Reuse Pi's selected-provider credentials. Copilot uses the saved OAuth GitHub login token when applicable; otherwise it uses the credentials resolved by Pi, which can include `COPILOT_GITHUB_TOKEN`. Ambient environment tokens do not override Pi's resolved credentials. Pi 1.0.3 does not include Gemini CLI in its built-in model catalog. Do not poll custom proxy endpoints or make model requests to obtain usage.

### Refresh and failure behavior

- Consume passive Codex response headers/stream events and Claude quota headers when available.
- Otherwise fetch on startup/provider switch, then roughly every four minutes without a fresh response update. Sample independent uniform ±⅛ jitter (3.5–4.5 minutes) for each attempt or fresh displayed-window update to spread fallback requests across sessions. Keep that deadline across unrelated window updates; a reported reset time still triggers an earlier refresh.
- Merge partial windows. A weekly-only signal must not replace a cached shorter window or postpone its refresh unless exhaustion changes the displayed window.
- Bound authentication, fetch, and response-body parsing by a shared nine-second timeout. Release stalled work so polling can recover.
- Provider switches clear usage immediately, cancel pending work, and invalidate late results. Gemini model switches also refresh model-specific usage.
- Missing credentials and explicit empty/unlimited responses clear usage. Temporary authentication, network, or parsing failures retain only the current provider's cached usage, dimmed; without cache, hide it.
- Invalid optional reset metadata must not discard otherwise valid usage. Zero usage is an empty bar, not an absent usage bar.
- Stop requests and timers on disable, disposal, and session shutdown.

### On-demand diagnostics

`/minfooter status` reports effective footer, usage, cost, and compact preferences, displayed fields, footer ownership, actual layout, and the cached quota state. It never reloads settings, resolves credentials, starts requests, or reinstalls the footer. Quota reasons distinguish unsupported selections, loading, absent quota, failed refreshes, and passed reset times. A missing usage request is reported as credentials unavailable or authentication/endpoint unsupported; diagnostics do not guess which cause applies. Quota diagnostics use fixed labels and never show tokens, headers, raw errors, or response bodies. The response-model value is shown only after rejecting control characters and line breaks.

- **Last response model:** When Pi records a different concrete `responseModel` on the latest assistant response on the active branch for the selected provider/model, status shows `Last response model: …`. It reads the local session only and omits missing, unsafe, or unchanged values without searching older responses.

### Verification limits

Parsing and lifecycle behavior have automated coverage. Authenticated provider endpoints have **not** been tested live. OpenCode Go's bearer-token response format and Copilot's public endpoint/enterprise compatibility remain unverified.

## Rate-limit status

When a provider answers 429, Pi waits and retries. The footer sets a temporary extension status (`minfooter-rate-limit`) so the pause is explained: `rate limited · retry in 20s`.

- The number comes from `retry-after` (seconds or a date) and is capped at one hour. Without a usable value the status is just `rate limited`.
- It is an estimate. Pi does not tell extensions when it will really retry.
- It clears when the countdown ends, on any later response that is not a 429, when Pi settles, and on shutdown.
- It is a normal status, so `showStatuses: false` hides it and narrow terminals may shorten it.
- A rate limit is not an empty quota. The usage bar is not changed by it.

## Potential ideas: cost and provider data

Not implemented. Keep the normal footer to one line; prefer on-demand details or temporary status over new permanent fields.

- **Reported vs. estimated cost.** Pi can mark a cost as provider-reported with `Usage.cost.totalFromProvider`. Keep the `~` on the session total unless every included cost is provider-reported. This does not require a billing request.

### Next provider candidate: OpenRouter key budget

Use OpenRouter's documented [current-key endpoint](https://openrouter.ai/docs/api/api-reference/api-keys/get-current-key) (`GET /api/v1/key`) with Pi's existing OpenRouter credential. If the selected key has a spending cap, show its cached `limit_remaining` in `/minfooter status` as `OpenRouter key budget remaining: $…`. Show zero when exhausted; omit the field for uncapped keys or when no usable value is available.

Keep the request opt-in and limited to official OpenRouter endpoints. `/minfooter status` should still only read cached data. This is a key spending cap, not account credits, subscription quota, or session cost. Do not add a quota bar or ask for a management key.

Other provider gaps to investigate, not a popularity ranking:

- **Radius:** Start with the last response model. Only consider a quota display if Radius supplies a reliable limit for the signed-in plan.
- **Qwen Token Plan:** The footer already hides PAYG estimates for these plans. Check whether Team and Individual plans, including their China variants, expose usage and reset times for the current key.

Verify endpoint behavior and credential scope before adding any polling. Hide unavailable values rather than guessing.

## Potential idea: provider icons

Not implemented. Explore a monochrome icon before the model name to identify the **connection provider**, not the model maker. For example, Claude served through OpenCode gets the OpenCode icon. Auth variants of the same service share an icon; OpenCode Zen and Go share one too. Emoji were considered and rejected for this direction.

This is a candidate mapping, not a popularity ranking or a verified list of Pi provider IDs. The initial shortlist is retained below; additional symbols are tentative visual associations, not official logos. Resolve actual provider IDs before implementation, and do not infer the provider from the model name.

| Connection provider | Candidate icon | Status / rationale |
|---|---|---|
| Anthropic / Claude direct | `✳` | Initial shortlist; starburst |
| OpenAI / Codex | `◎` | Initial shortlist; circular mark |
| Google Gemini | `✦` | Initial shortlist; sparkle |
| GitHub Copilot | `` | Initial shortlist; Nerd Font GitHub glyph (U+F113) |
| OpenCode Zen / Go | `▣` | Block-like mark |
| OpenRouter | `⇄` | Initial shortlist; routing |
| Amazon Bedrock | `▤` | Tentative; stacked foundation |
| Azure OpenAI | `△` | Tentative; angular mark |
| Google Vertex AI | `⋈` | Tentative; connected vertices |
| Groq | `»` | Tentative; speed |
| Cerebras | `▦` | Tentative; chip grid |
| Together AI | `⋈` | Tentative; connection; collides with Vertex, revisit |
| Fireworks AI | `※` | Tentative; burst |
| DeepSeek direct | `≈` | Initial shortlist; water association |
| Mistral direct | `≋` | Initial shortlist; wind |
| xAI direct | `𝕏` | Tentative; check legibility and font coverage |
| Z.ai direct | `Z` | Tentative; plain-letter fallback |
| Moonshot / Kimi direct | `☾` | Tentative; moon |
| Alibaba / Qwen direct | `Q` | Tentative; plain-letter fallback |
| MiniMax direct | `M` | Tentative; plain-letter fallback |
| Ollama, llama.cpp, LM Studio | `⌂` | Initial shortlist; shared local-provider mark |
| Unknown / custom endpoint | `◇` | Initial shortlist; neutral fallback |

Examples: `✳ sonnet`, `▣ deepseek-v4.1-flash`, `⇄ anthropic/claude-sonnet`. An OpenAI-compatible API alone does not establish OpenAI as the provider; unknown services retain the fallback.

Font coverage and terminal column widths remain unverified. Check the candidates in a real terminal before adopting them; Nerd Font support does not guarantee every symbol is present. Keep any future icon and model label in the same width-accounted, truncatable unit. Whether icons supplement or replace the optional textual provider prefix remains undecided.

## Local development

Requires Node.js >=22.19.0. Local dependencies pin Pi 1.12.0; compatibility CI targets Pi 1.0.3, 1.1.0, 1.3.0, 1.4.0, 1.5.0, 1.6.0, 1.6.1, 1.7.0, 1.8.0, 1.9.0, 1.9.1, 1.10.0, 1.11.0, and 1.12.0 on Node.js 22.19.0. Peer dependencies declare Pi >=1.0.3 <1.13.0. Provider requests are mocked; version coverage does not guarantee compatibility with every intervening or future release.

```bash
npm ci
npm run check
npm test

# Isolated interactive preview; Pi loads TypeScript directly, no build needed:
pi --no-extensions -e ./extensions/index.ts
```

Use `/reload` after edits. For a persistent development install:

```bash
ln -s "$PWD/extensions" ~/.pi/agent/extensions/minimal-footer
```

For a manual install, copy `extensions/*` into `~/.pi/agent/extensions/`.

### Plugin integration

Use Pi's standard status API to contribute text without replacing the footer:

```typescript
ctx.ui.setStatus("my-extension", "Working");
ctx.ui.setStatus("my-extension", "Ready"); // update the same entry
ctx.ui.setStatus("my-extension", undefined); // remove it
```

Use a unique key. Pi requests a redraw when statuses change; no footer-specific event is needed. `showStatuses` controls status visibility. Narrow terminals may truncate or omit entries to preserve model/context and usage information.

Footer ownership is exclusive: another extension calling `ctx.ui.setFooter()` replaces this footer. Usage requests, new Git queries, and footer-owned timers stop on disposal; an in-flight Git query may complete, but lifecycle state refreshes alone never start one.

#### Session-only footer control

Footer, usage, and cost controls apply to both layouts. Compact mode has its own session-only control below. None bypass editor-ownership safeguards.

Extensions can temporarily override footer visibility without changing the user's saved setting:

```typescript
pi.events.emit("pi-minimal-footer:set-enabled", { enabled: false });
pi.events.emit("pi-minimal-footer:set-enabled", { enabled: true });
```

Emit after this extension's `session_start` handler has run; events before startup or after shutdown are ignored. The payload must contain a boolean `enabled`; invalid payloads are ignored. Changes are silent and do not write settings.

The latest explicit action wins: `/minfooter on/off` changes the current footer and saves the preference, while this event changes only the current session. Normal refreshes never undo the choice. A new session or extension reload starts from the saved preference.

Disabling restores Pi's default footer only if we still own the active footer; otherwise it leaves the active footer untouched. Enabling explicitly installs our footer and may replace another extension's footer. Repeated enable events while we own it do nothing; `/minfooter on` reloads settings and reinstalls the footer. Neither action restores a previous extension's footer. A coordinating extension must choose the active footer—there is no priority stack or automatic reactivation.

#### Session-only compact editor control

```typescript
pi.events.emit("pi-minimal-footer:set-compact-enabled", { enabled: true });  // compact editor
pi.events.emit("pi-minimal-footer:set-compact-enabled", { enabled: false }); // normal footer
pi.events.emit("pi-minimal-footer:set-compact-enabled", { enabled: null });  // restore saved compactEditor
```

- A boolean overrides `minFooter.compactEditor`; `null` clears the override using the cached setting. No settings writes or notifications.
- Emit after this extension's `session_start` handler. Events outside an active session and invalid payloads are ignored. Repeated values or unchanged effective layouts do not swap editors.
- Layout changes reinstall only an enabled, owned footer. They never enable the footer or reclaim another extension's footer/editor. Competing editors retain the normal-row fallback.
- Draft text survives swaps; collapsed pastes expand. Cursor position, undo state and input history are not transferred between editors.
- The override survives footer toggles and reinstallation, but resets on session start/shutdown and extension reload.

#### Session-only usage control

Control the subscription bar and quota queries independently of footer visibility. This does not affect the `showCost` setting or cost fallback:

```typescript
pi.events.emit("pi-minimal-footer:set-usage-enabled", { enabled: false }); // suppress usage
pi.events.emit("pi-minimal-footer:set-usage-enabled", { enabled: true });  // enable usage
pi.events.emit("pi-minimal-footer:set-usage-enabled", { enabled: null });  // restore saved showUsage
```

- A boolean overrides `minFooter.showUsage`; `null` clears the override. No settings writes or notifications.
- Emit after this extension's `session_start` handler. Events outside an active session, missing `enabled`, and values other than boolean or `null` are ignored. Repeated override values do nothing.
- Disabling clears cached usage, cancels pending requests, and stops timers. Late results and passive provider updates cannot revive usage.
- Enabling selects usage only while the footer is enabled, owns a live renderer, and runs in TUI mode. It never installs or replaces a footer.
- Changes request a redraw without reinstalling the renderer or refreshing Git.
- The override survives footer toggles and reinstallation, but resets on session start/shutdown and extension reload. Clearing it uses the cached setting; settings reload at the normal installation boundaries.
- No automatic host detection. A coordinating extension can suppress duplicate quota reporting, for example when a terminal plugin already displays usage.

#### Session-only cost control

Control the estimated session cost fallback independently of subscription usage:

```typescript
pi.events.emit("pi-minimal-footer:set-cost-enabled", { enabled: false }); // hide cost
pi.events.emit("pi-minimal-footer:set-cost-enabled", { enabled: true });  // allow cost
pi.events.emit("pi-minimal-footer:set-cost-enabled", { enabled: null });  // restore saved showCost
```

- A boolean overrides `minFooter.showCost`; `null` clears the override using the cached setting. No settings writes or notifications.
- Emit after this extension's `session_start` handler. Events outside an active session and invalid payloads are ignored. Repeated override values do nothing.
- Cost remains a fallback: available enabled subscription usage takes priority, and unpriced or subscription-backed models remain ineligible.
- Changes only request a redraw. They do not affect quota queries, refresh Git, reinstall the renderer, enable the footer, or reclaim another extension's footer/editor.
- The override applies to both layouts, survives footer toggles and reinstallation, and resets on session start/shutdown and extension reload.

#### Potential state reporting (not implemented)

- **Purpose:** let coordinating extensions observe footer operating state.
- **Notification:** potential `pi-minimal-footer:state-changed` event.
- **Query:** let late subscribers request the current state.
- **State:** effective footer/usage preferences, requested compact mode, actual layout (`compact`, `normal`, `inactive`), footer ownership.
- **Distinction:** compact requested ≠ compact active; footer disabled ≠ replaced by another extension.
- **Emit on:** startup, shutdown, preference changes, layout changes, ownership changes—only when state differs.
- **Exclude:** loading progress, token counts, quota values, Git updates, redraws.
- **Before implementation:** identify a concrete consumer; define the query contract and reliable ownership-change detection.

### Code map

- `extensions/index.ts`: Pi events/commands, footer ownership, model/context formatting, theme application, and module wiring.
- `extensions/lib/compact-editor.ts`: bottom-border overlay, custom-editor ownership, and expanded-draft preservation during editor swaps.
- `extensions/lib/footer-settings.ts`: defaults, validation, and settings persistence; preserves unrelated preferences.
- `extensions/lib/footer-layout.ts`: width allocation and truncation of supplied segments, independent of Pi lifecycle and theme selection.
- `extensions/lib/git-status.ts`: Git divergence state, stale-result protection, highlight pulses, local polling, and optional fetch/cancellation. The active renderer starts/stops this lifecycle; superseded renderer disposal cannot stop its replacement.
- `extensions/lib/usage-limits.ts`: usage refresh, cache, cancellation, and bar/reset rendering.
- `extensions/lib/rate-limit-status.ts`: reads `retry-after` and runs the countdown for the temporary rate-limit status.
- `extensions/lib/usage-providers.ts`: authentication, endpoint selection, and named private provider parsers. `parseUsageWindows` gates supported endpoints, dispatches parsing with an explicit snapshot, and centrally distinguishes valid windows, absence, and malformed responses.
- `tests/min-footer.test.mjs`: settings, session lifecycle, and context-format integration coverage.
- `tests/compact.test.mjs`: compact borders, terminal widths, autocomplete preservation, editor ownership, and collapsed-paste contents across swaps.
- `tests/preference-control.test.mjs`: session-only footer, usage, and cost controls in normal and compact editor layouts.
- `tests/layout.test.mjs`: layout, ANSI/Unicode, and usage bar/reset formatting.
- `tests/git.test.mjs`: fetch jitter, live ownership, stale queries across refresh/restart/directory changes, and Git highlighting with a temporary repository.
- `tests/usage-lifecycle.test.mjs`: usage authentication, polling, cancellation, passive updates, and provider integration.
- `tests/helpers/footer-fixture.mjs`: shared real-loader/context helpers and per-process isolated agent/home setup, default settings resets, and teardown.
- `tests/usage-parsing.test.mjs`: provider parsing.
- `tests/persistence-order.test.mjs`: real `AgentSession` message persistence and post-persistence footer usage.

Settings live under `minFooter` in Pi's configured agent directory. Reload them on session start, footer commands and effective footer-control changes; usage/cost-control changes and ordinary refreshes use cached settings. Migrate deprecated `showSkills` to `showStatuses` on load; the new key takes precedence. Persist via a temporary file and atomic replacement, preserving unrelated settings, file permissions and symlink targets. A failed migration still uses the migrated preferences in memory. Only install the footer in interactive terminal mode.

### Checking changes

Run `npm run check` and `npm test` for behavior changes. On Node 26, `npm run coverage` measures only `extensions/**/*.ts` (including unloaded files) and generates an ignored `coverage.svg` badge. Jiti source maps are enabled and its filesystem cache is disabled so transformed code maps back to extension source. The coverage workflow publishes the badge to the dedicated `coverage` branch after successful pushes to `main`; pull requests measure coverage without publishing. Each test file can also run independently, e.g. `node --test tests/git.test.mjs`. Keep the default per-file process isolation: the shared footer fixture sets isolated agent/home environment paths before importing Pi and resets settings and `Math.random` for each test. Provider requests are mocked; numeric context formatting remains real-loader integration coverage. Cover relevant cases:

- Layout: narrow widths, ANSI/wide Unicode, field priority, and separator modes.
- Compact editor: border/theme consistency, overflow priority, autocomplete, draft preservation, competing editors, and disposal. Automated coverage and an isolated interactive startup/toggle smoke test do not replace manual path-completion, image-paste, keybinding, resize, and working-state checks.
- Git: divergence, synced styling, highlight expiry/restart, and user submissions versus tool turns.
- Subscription usage: provider switches, timeouts, stale cache, partial updates, and malformed/missing metadata.

Preview font-dependent appearance in a real terminal; width checks cannot prove glyph availability.

Keep release notes in [CHANGELOG.md](CHANGELOG.md), and keep the README focused on installation and daily use. Preserve [upstream MIT attribution](extensions/lib/LICENSE) when changing adapted provider code.
