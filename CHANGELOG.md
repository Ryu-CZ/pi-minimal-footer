# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.20.1] - 2026-12-28

### Added

- Support Pi 1.12.0 (peer range now `>=1.0.3 <1.13.0`).

### Fixed

- OpenCode Go usage bars now read the nested `usage` response format, which previously showed as malformed. The old flat format still works. Thanks to [@PeraSoluciones].

## [0.20.0] - 2026-12-22

### Added

- Radius: `(sub)` or `(payg)` next to the session cost shows which credits paid for the latest response.

### Fixed

- Show the session cost when signed in to Radius; it was hidden as if it were a flat subscription.
- Declare and test support for Pi 1.9.0 through 1.11.0 (peer range now `>=1.0.3 <1.12.0`).

## [0.19.1] - 2026-12-07

### Fixed

- If `showGitDirty` is on, the `*` next to your Git branch no longer disappears when you have thousands of changed files.
- The “retry in” countdown no longer shows time left if the wait already ended while Pi was frozen.

## [0.19.0] - 2026-12-07

### Added

- Opt-in `showGitDirty` marks branches with uncommitted changes using `*`.

## [0.18.0] - 2026-12-04

### Added

- Temporary `rate limited · retry in Ns` status while a provider answers 429.

### Fixed

- Declare and test support for Pi 1.8.0 (peer range now `>=1.0.3 <1.9.0`).

## [0.17.0] - 2026-12-01

### Added

- `/minfooter status` shows which model answered the last response when the provider reports a model different from the one you selected.

### Fixed

- Declare and test support for Pi 1.7.0 (peer range now `>=1.0.3 <1.8.0`).

## [0.16.2] - 2026-11-20

### Added

- Support Pi 1.6.0.

### Fixed

- Restore automatic publication of the README coverage badge.

## [0.16.1] - 2026-11-18

### Added

- Live README coverage badge measuring only extension source code.

### Fixed

- Prioritize exhausted subscription quotas, showing the latest known reset when multiple quotas block usage.

## [0.16.0] - 2026-11-14

### Changed

- Rename `showSkills` to `showStatuses`, automatically migrating saved settings on load.
- Update Pi development dependencies to 1.5.2; type checks and all 177 tests pass against this version.

### Fixed

- Preserve shared settings when a footer settings write or migration fails.
- Hide misleading pay-per-token estimates for Qwen Token Plan subscriptions, including regional and individual variants.

### Deprecated

- `showSkills` remains a fallback when migration cannot be saved; use `showStatuses` instead.

## [0.15.0] - 2026-11-10

### Added

- Subscription usage bar for ChatGPT sign-ins (pi's `openai` provider), sharing the Codex usage endpoint and parser. Ordinary `sk-` API keys and custom OpenAI-compatible endpoints remain excluded.

### Fixed

- Confirm compatibility with Pi 1.5.2, including compact editor mode.

## [0.14.0] - 2026-11-05

### Added

- `/minfooter status` shows effective settings, active layout, and cached quota diagnostics without changing settings or making requests.

### Changed

- Declare Pi support as >=1.0.3 <1.6.0, matching the compatibility CI version families.

### Fixed

- Unknown `/minfooter` arguments now show usage instead of toggling the footer.
- Developer-guide links now work from the installed npm README.
- Invalid boolean settings now use their defaults instead of unexpectedly hiding fields or changing behavior.
- Footer toggles no longer overwrite unreadable or malformed shared settings files; the session toggle still works.

## [0.13.0] - 2026-11-04

### Added

- Hide estimated session cost separately with `showCost: false`. `showUsage` now controls only subscription usage.
- Session-only cost visibility control via `pi-minimal-footer:set-cost-enabled` (`true`/`false` override, `null` restores `showCost`).

## [0.12.0] - 2026-11-04

### Added

- Show estimated session cost when you pay per token. Subscription usage still takes priority; local servers without pricing show neither.

## [0.11.1] - 2026-11-03

### Changed

- Confirm compatibility with Pi 1.5.0, including compact editor mode, while retaining Pi 1.4.0 support.

## [0.11.0] - 2026-11-02

### Added

- Switch compact editor mode for the session with `pi-minimal-footer:set-compact-enabled`, without changing saved settings.

### Changed

- Show compact editor mode in a README preview and move compatibility details to the developer guide.
- Keep separators only between footer items, removing the leading `` and extra spacing before statuses in both modes.
- Match `·`, ``, and `` separators to the editor’s thinking-level color in non-compact mode too.

## [0.10.1] - 2026-11-01

### Changed

- Paths: keep the current directory visible by shortening parent directories first.
- Compact editor: match `·`, ``, and `` separators to the thinking-level border color.

### Fixed

- Smaller npm download; previews and development notes remain available on GitHub.

## [0.10.0] - 2026-10-31

### Added

- Experimental, opt-in `minFooter.compactEditor` places the status line in the editor's bottom separator to save one terminal row.

### Fixed

- Clarify context versus subscription usage in previews, add a customized footer example, and correct outdated installation guidance.

## [0.9.0] - 2026-10-30

### Added

- Optional provider prefix (`minFooter.showProvider`) and colored thinking level (`minFooter.showThinking`), both off by default. Thanks to [@mkaros2025].
- Hide subscription usage and stop its background queries with `minFooter.showUsage: false`. Thanks to [@mkaros2025].
- Other extensions can show or hide subscription usage for the session without changing saved preferences (`pi-minimal-footer:set-usage-enabled`).

### Changed

- Context label turns yellow at 85% and red at 92% of the configured compaction threshold.

## [0.8.1] - 2026-10-28

### Fixed

- Apply changed context-display settings immediately when enabling the footer or starting a session
- Prevent outdated Git counts and highlights after switching directories, replacing the footer, or disabling it
- Correct documentation and previews to match current context formatting, usage-bar behavior, and settings

## [0.8.0] - 2026-10-28

### Added

- Optional percentage context display, e.g. `24.7%/500k`, enabled with `minFooter.contextAsPercentage`

### Changed

- Clearer default context counts, e.g. `0.78k/500k`, `1.0k/500k`, and `124k/500k`, with explicit units on both values

## [0.7.1] - 2026-10-16

### Fixed

- Use the correct Copilot account credentials when displaying quota usage
- Keep extension statuses on one footer line when they contain newlines or tabs

- Cover Pi 1.3.0 in compatibility checks

## [0.7.0] - 2026-10-13

### Fixed

- Remove an unused, completed implementation plan from the documentation

### Added

- Programmatically enable or disable the footer for the current session without changing saved settings:
  ```typescript
  pi.events.emit("pi-minimal-footer:set-enabled", { enabled: false }); // disable
  pi.events.emit("pi-minimal-footer:set-enabled", { enabled: true });  // enable
  ```

### Changed

- Strengthen TypeScript checks and make provider endpoint lookups explicit
- Refine the package description and discovery keywords
- Shorten the README introduction and use a thinner footer preview; keep the Pi package preview unchanged

## [0.6.0] - 2026-10-08

### Fixed

- Run Git queries only while the extension owns a live TUI footer; explicit enable resumes querying
- Reject Git refresh and fetch timeout settings above Node's maximum timer delay, preserving the 91- and 17-second fallbacks
- Replace fixed sleeps in Git fetch jitter tests with bounded waits for child completion and retry scheduling

### Changed

- Keep the README user-focused; move compatibility and plugin API details to the developer guide
- Document the rationale for brief Git pulses and live-footer refresh ownership
- Pulse the whole Git section bold for one second when divergence changes, replacing the two-user-submission count highlight; preserve unsynced/synced foreground colors and cancel the pulse on disposal

### Added

- Opt-in `minFooter.gitFetch` background fetch on footer startup and every five minutes with ±⅛ jitter; silent failures, no interactive credential prompts, configurable `gitFetchTimeoutSeconds` (default 17), and cancellation on footer disposal

## [0.5.3] - 2026-10-07

### Changed

- Refresh local Git divergence while Pi is idle every 91 seconds by default, configurable through `minFooter.gitRefreshSeconds`; stop polling when the footer is disposed and never fetch remote refs

## [0.5.2] - 2026-10-07

### Added

- Publish the same extension as the official scoped mirror `@ryu-cz/pi-minimal-footer`, while retaining `pi-minimal-footer` as the original release path
- Document both installation names and warn users to install only one

## [0.5.1] - 2026-10-07

### Changed

- Keep the whole Git section in normal text foreground while commits remain to push or pull, returning to dim when synced
- Bold changed Git divergence arrows/counts for two user submissions; further changes restart the highlight, while tool turns and extension prompts do not consume it

## [0.5.0] - 2026-10-07

### Added

- Show Git upstream divergence next to the branch, for example ` main ↑2 ↓1`; `↑` is local commits to push and `↓` is upstream commits to pull

### Changed

- Query Git divergence asynchronously and omit it safely when the repository has no upstream or Git is unavailable

## [0.4.2] - 2026-10-07

### Fixed

- Point pi.dev package preview metadata to a dedicated 16:9 PNG (1280×720), preserving the footer image without stretching or cropping

## [0.4.1] - 2026-10-07

### Changed

- Restructure README with separate left/right feature lists, clearer context and subscription usage guidance, explicit adapter verification limits, and source installation under development
- Refresh the vision contract for the two-cell baseline, bracketed bars, and nine-second timeout
- Explain cache retention, refresh jitter, exact-model quota selection, and readability thresholds with rationale comments; update the source footer example to show brackets

### Fixed

- Restore reset-label-only usage on terminals too narrow for a bracketed cell, with regression coverage for reset-only, hidden-usage, and one-cell width boundaries
- Align usage detection and regression expectations with bracketed bars, the two-cell baseline, bracket-aware width allocation, and ten-cell rounding for small percentages

## [0.4.0] - 2026-10-07

### Added

- `minFooter.maxUsageBarCells` (default `10`) to cap the subscription usage bar length; use a positive integer such as `4` for a compact bar, excluding brackets and reset time

### Changed

- Reduce the compact subscription usage bar baseline from five to two cells before expanding into spare space up to the configured cap
- Add one space at each footer edge, reserving those columns when fitting narrow terminals
- Refresh README and package-gallery PNG previews with the current footer, edge padding, and live OpenAI Codex subscription usage

## [0.3.3] - 2026-10-07

### Changed

- Add square brackets around the subscription usage bar so its beginning and end remain visible when empty
- Randomize subscription usage fallback refreshes by ±⅛ of the four-minute interval (3.5–4.5 minutes), preserving reset-time checks and deadlines across unrelated window updates
- Raise the subscription usage request timeout from five to nine seconds before aborting stalled authentication, fetch, or response-body waits

## [0.3.2] - 2026-10-06

### Changed

- Rename provider quota terminology to subscription usage in documentation, code, and tests; behavior is unchanged

## [0.3.1] - 2026-10-06

### Fixed

- Keep quota requests and timers stopped after another extension removes or replaces the footer, even when the model changes; explicit reinstallation restores polling
- Use all spare columns for responsive quota bars when the left group is absent
- Fall back to default settings when the JSON root is null, a scalar, or an array

### Changed

- Clarify renderer ownership and layout budgeting with rationale comments; isolate reset-label formatting and name shared bar-size limits

## [0.3.0] - 2026-10-06

### Added

- `minFooter.powerlineSeparator` (default `true`); set to `false` for a single-space fallback when the terminal font lacks Powerline glyphs

### Changed

- Keep README focused on installation and daily use; move design constraints, developer guidance, and provider details into `VISION.md`
- Separate directory and git branch with ``; render each extension status as its own `` tab, without footer-added parentheses or pipes
- Group model, context, and quota with spaced ` · ` separators
- Join the quota bar and reset label without an intervening space
- Show reset labels as local `↻HH:mm` through 24 hours, remaining whole days/hours above 24 hours (e.g., `↻1d8h`), and whole days above 10 days (e.g., `↻12d`)
- Grow the quota bar from five to ten cells using spare footer columns, improving steps from 2.5% to 1.25% without shortening other fields; retain the smaller fallback on very narrow terminals

## [0.2.0] - 2026-10-05

### Added

- Usage limits for the selected provider: OpenAI Codex, Claude OAuth, GitHub Copilot, Gemini CLI, MiniMax (global/CN), Kimi Coding, and OpenCode Go
- Show the shortest available quota window, including weekly/monthly when no shorter quota exists; omit reset time when the provider does not report it
- Compact five-cell Braille quota bar with nine bottom-up fill states (`⠀`, `⡀`, `⣀`, `⣄`, `⣤`, `⣦`, `⣶`, `⣷`, `⣿`), 2.5% steps, and green/amber/red usage colors
- Absolute local reset time marked with `↻` in 24-hour format, e.g. `⣿⣶⠀⠀⠀ ↻16:40`, without provider/window labels or numeric percentages
- Passive Codex/Claude quota updates from provider responses, with four-minute usage-endpoint fallback and reset-time refresh using Pi's existing credentials
- Immediate quota clearing and request/timer cancellation on provider switch; ignore late results and dim only the current provider's cached quota after temporary refresh failures
- Hide usage for local/unsupported models, missing credentials, or absent applicable limits; stop quota work on footer teardown, disable, and session shutdown
- README examples and documentation for the complete usage feature, its shading, reset time, refresh behavior, and edge cases
- Honorable mention to Can Celik (@ogulcancelik): provider usage-fetching and quota-parsing logic copied and adapted from [@ogulcancelik/pi-minimal-footer](https://pi.dev/packages/@ogulcancelik/pi-minimal-footer), with upstream MIT attribution retained

### Changed

- Group directory and git branch on the left; keep extension statuses, model, context, and quota on the right in one line, with extra spacing before quota
- Shorten location and statuses on narrow terminals, shrink quota before truncating model/context, and preserve the reset time
- Simplify quota header parsing and footer width calculations; remove the unused duplicate Claude header parser

### Fixed

- Release stalled quota authentication, fetch, and response-body waits after five seconds so scheduled polling can recover; ignore late results after timeout or provider switch
- Merge partial Codex/Claude quota signals without replacing a cached shorter window or postponing its four-minute refresh when only longer windows update
- Preserve dim cached usage after malformed responses, while explicit empty/unlimited quotas clear it; retain valid usage when optional reset metadata is invalid
- Accept Kimi used-only quotas and week/month durations, and derive Codex reset times from relative endpoint delays when an absolute timestamp is unavailable
- Clear cached quota when Pi reports missing credentials; retain dim cached usage for temporary authentication failures and recover after credentials are restored

## [0.1.3] - 2026-10-05

### Added

- Strict TypeScript type checking for the Pi extension

### Changed

- Refresh README and package-gallery screenshots with Pi 1.0.3 and the current minimal footer
- Refresh context after persisted turns, final agent settlement, compaction, and session-tree navigation without reinstalling the footer on each event
- Read `minFooter` from Pi's configured agent directory at session start or explicit toggle; retain unrelated settings
- On narrow terminals, shrink/drop the path, then extension statuses, then git branch before truncating model/context

### Fixed

- Preserve right alignment on narrow terminals after dropping extension statuses or git branch, including truncated model/context
- Avoid stale branch subscriptions and render references after footer teardown
- Abbreviate home only for the exact home path or its children
- Show the custom footer only in terminal UI mode
- Clarify that `showSkills` displays extension statuses, not installed skills

## [0.1.2] - 2026-09-01

### Changed

- Updated the Node.js engine declaration to match current Pi releases (`>=22.19.0`)
- README polish: remove internal API jargon, fix `e.g.,` comma, tighten config section

### Fixed

- Keep merged footer settings non-optional so the extension passes strict TypeScript checks
- Footer no longer overflows on narrow terminal windows — truncate the path (then the right side) to fit the terminal width using pi-tui's `truncateToWidth`, instead of emitting a line wider than the terminal (which crashed pi)

## [0.1.1] - 2026-06-15

### Added

- Preview screenshot (`preview.png`) and `pi.image` gallery metadata for pi.dev/packages
- README badges: npm version, downloads, and license
- Screenshot preview rendered directly in README

### Changed

- Model and context usage rendered in **bold** for better at-a-glance scanning
- README tagline tightened to "A clean, compact one-line footer for pi."

### Fixed

- Skills segment no longer shows trailing `|` separator when one skill has an empty status value

## [0.1.0] - 2026-06-15

First npm-ready release.

### Added

- Minimal footer extension for pi — replaces the default footer with a clean, compact status line
- **Working directory** segment — shows relative path from home (`~/...`)
- **Active skills** segment — shows extension statuses
- **Git branch** segment — current branch with Nerd Fonts icon (``)
- **Model** segment — active model ID
- **Context usage** segment — tokens used / context window (e.g. `12/128k`)
- **Configuration** — all segments individually toggleable via `~/.pi/agent/settings.json`
- **`/minfooter` command** — toggle the extension on/off from chat
- MIT License

### Changed

- Context usage display deduplicates `k`/`M` suffix — shows `4/200k` instead of `4k/200k`
- Context usage format removes spaces around `/` separator
- README updated with Nerd Fonts git icon and npm install instructions
- Package metadata expanded for npm release (`author`, `files`, `engines`, `keywords`, `homepage`, `bugs`)

## [0.0.0] - 2026-06-13

### Added

- Project scaffold — `extensions/index.ts` with basic footer structure, `package.json` with pi extension manifest, `README.md`, `LICENSE` (MIT)

[@mkaros2025]: https://github.com/mkaros2025
[@PeraSoluciones]: https://github.com/PeraSoluciones

[Unreleased]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.20.1...HEAD
[0.20.1]: https://github.com/Ryu-CZ/pi-minimal-footer/releases/tag/v0.20.1
[0.20.0]: https://www.npmjs.com/package/pi-minimal-footer/v/0.20.0
[0.19.1]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.19.0...v0.19.1
[0.19.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.18.0...v0.19.0
[0.18.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.17.0...v0.18.0
[0.17.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.16.2...v0.17.0
[0.16.2]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.16.1...v0.16.2
[0.16.1]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.16.0...v0.16.1
[0.16.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.11.1...v0.12.0
[0.11.1]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.10.1...v0.11.0
[0.10.1]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.10.0...v0.10.1
[0.10.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.8.1...v0.9.0
[0.8.1]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.7.1...v0.8.0
[0.7.1]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.5.3...v0.6.0
[0.5.3]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.5.2...v0.5.3
[0.5.2]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.5.1...v0.5.2
[0.5.1]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.4.2...v0.5.0
[0.4.2]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.3.3...v0.4.0
[0.3.3]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.3.2...v0.3.3
[0.3.2]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.1.3...v0.2.0
[0.1.3]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/Ryu-CZ/pi-minimal-footer/compare/v0.0.0...v0.1.0
[0.0.0]: https://github.com/Ryu-CZ/pi-minimal-footer/releases/tag/v0.0.0
