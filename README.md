# pi-minimal-footer

<p>
  <a href="https://www.npmjs.com/package/pi-minimal-footer"><img src="https://img.shields.io/npm/v/pi-minimal-footer" alt="npm version"></a>
  <a href="https://github.com/Ryu-CZ/pi-minimal-footer/actions/workflows/coverage.yml"><img src="https://raw.githubusercontent.com/Ryu-CZ/pi-minimal-footer/coverage/badge.svg" alt="Extension source line coverage"></a>
  <a href="https://www.npmjs.com/package/pi-minimal-footer"><img src="https://img.shields.io/npm/dt/pi-minimal-footer" alt="npm downloads"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/pi-minimal-footer" alt="license"></a>
  <a href="https://pi.dev/packages/pi-minimal-footer"><img src="https://img.shields.io/badge/pi-package-1a1a2e" alt="pi package"></a>
</p>

An opinionated, compact, one-line status bar for [Pi](https://github.com/earendil-works/pi).

![Footer preview: ~/git/project   main ↑2, right-aligned 🧠 Karpathy  🪽 Icarus  gpt-6-sol · 12k/256k · subscription usage bar at 44% with reset time](https://raw.githubusercontent.com/Ryu-CZ/pi-minimal-footer/main/media/preview.png)

**Left**

- Working directory: `~/git/project`
- Git branch: ` main ↑2 ↓1` (`↑` to push, `↓` to pull)

**Right**

- Extension statuses: `🧠 Karpathy  🪽 Icarus`
- Model: `model`
- Context usage: `12k/256k` (default), or `4.7%/256k` with `contextAsPercentage: true`
- Subscription usage: `[⣿⣿⣿⣿⣄⠀⠀⠀⠀⠀]↻1d8h`, or estimated session cost: `~$0.123`

## Install

Requires Node.js >=22.19.0. Interactive terminal UI only. Compatibility CI covers Pi 1.0.3, 1.1.0, 1.3.0, 1.4.0, 1.5.0, 1.6.0, 1.6.1, 1.7.0, 1.8.0, 1.9.0, 1.9.1, 1.10.0, 1.11.0, and 1.12.0, including compact-editor mode. Declared support is Pi >=1.0.3 <1.13.0; intervening versions are not individually verified.

```bash
pi install npm:pi-minimal-footer
```

## Commands

| Command | Action |
|---|---|
| `/minfooter` | Toggle footer |
| `/minfooter on` | Enable |
| `/minfooter off` | Disable |
| `/minfooter status` | Show effective settings, layout/ownership, and cached quota and response-model diagnostics |

`status` does not change settings, reclaim the footer, resolve credentials, or make requests. It reports cached quota state and local session metadata; missing credentials and unsupported authentication/endpoints share a diagnostic reason. When Pi records a different concrete response model for the latest assistant response on the active branch for the currently selected provider and model, status includes it. Unknown arguments show usage without toggling.

## Settings

Edit `minFooter` in Pi's agent `settings.json` (normally `~/.pi/agent/settings.json`). All defaults are shown below. Apply edits with `/reload` or `/minfooter on`.

```json
{
  "minFooter": {
    "enabled": true,
    "compactEditor": false,
    "showGitBranch": true,
    "showGitDirty": false,
    "showStatuses": true,
    "showPath": true,
    "showModel": true,
    "showContext": true,
    "showProvider": false,
    "showThinking": false,
    "showUsage": true,
    "showCost": true,
    "contextAsPercentage": false,
    "powerlineSeparator": true,
    "gitRefreshSeconds": 91,
    "gitFetch": false,
    "gitFetchTimeoutSeconds": 17,
    "maxUsageBarCells": 10
  }
}
```

- `compactEditor` embeds the footer in the editor's bottom separator, saving one row; experimental, default `false`. See [compact editor](#compact-editor) for limitations.
- `showProvider` prefixes the model with its provider id, e.g. `opencode-go/deepseek-v4.1-flash`; default `false`.
- `showThinking` appends the thinking level for reasoning models, e.g. `deepseek-v4.1-flash high` or `thinking off`, in the theme's thinking-level color; default `false`.
- `showStatuses` shows **extension status text**, not installed skills. The footer does not add the example statuses itself. Deprecated `showSkills` is automatically migrated on first load after updating; `showStatuses` wins if both exist. If settings cannot be written, the legacy key still works.
- `showUsage` shows subscription usage; set it to `false` to hide the bar and stop quota queries. Default `true`.
- `showCost` shows estimated session cost when no subscription bar is shown. Set it to `false` to hide cost. Default `true`.
- Set `powerlineSeparator` to `false` for plain spaces instead of `` / `` if your font lacks those glyphs. The git icon `` and sync arrows also need compatible glyphs; hide Git data with `showGitBranch: false` if needed.
- `showGitDirty`: append `*` to the branch when there are staged, unstaged, or untracked changes; default `false`.
- `gitRefreshSeconds`: local refresh interval; `1`–`2147483` seconds; default `91`.
- `gitFetch`: background fetch on startup, then roughly 5 minutes after each attempt completes; failures are silent; default `false`.
- `gitFetchTimeoutSeconds`: fetch timeout; `1`–`2147483` seconds; default `17`. Invalid timer settings use their defaults.
- `maxUsageBarCells` caps the Braille bar length (excluding brackets and reset time). Use a positive integer, e.g. `4` for a compact bar; invalid values fall back to `10`.

With `showProvider` and `showThinking` enabled:

![Customized footer with provider prefix, high thinking level and matching purple separators, 12k/256k context, and 44% subscription usage](https://raw.githubusercontent.com/Ryu-CZ/pi-minimal-footer/main/media/customized-preview.png)

### Compact editor

Set `"compactEditor": true` to replace both the footer and prompt editor, embedding the status line in the prompt's bottom separator to save one row:

![Compact editor with high-thinking purple borders and separators, 12k/256k context, and 44% subscription usage](https://raw.githubusercontent.com/Ryu-CZ/pi-minimal-footer/main/media/compact-preview.png)

Switching layouts preserves draft text, but not cursor position or undo state. Prefer switching before composing a prompt.

See [compatibility and layout-switching details](https://github.com/Ryu-CZ/pi-minimal-footer/blob/main/VISION.md#compact-editor-contract).

## Reading the footer

### Git

Counts require a configured upstream. Unsynced branches use normal text color; synced branches are dim. Count changes pulse the whole Git section bold for one second; further changes restart the pulse.

### Context

`12k/256k` means tokens used / context window. Set `"contextAsPercentage": true` to show `4.7%/256k` instead. Unknown usage shows `?/256k` when the window is known, or `?` otherwise.

The context label turns yellow at 85% and red at 92% of Pi's configured compaction threshold, in either display mode.

### Usage or cost

- **Subscription:** shows your allowance when available and `showUsage` is enabled; this takes priority.
- **Pay per token:** shows estimated session cost when `showCost` is enabled, e.g. `~$0.123` (USD)—not your account balance or final bill.
- **Neither available:** hides the field, as with a local llama.cpp server without pricing.
- **Radius:** shows the estimated cost, with `(sub)` for membership credits or `(payg)` for pay-as-you-go once a response reports which was used. There is no allowance bar.

#### Subscription usage

`[⣿⣿⣿⣿⣄⠀⠀⠀⠀⠀]↻1d8h` shows **subscription allowance used** (44% here), not context usage.

- **Bar:** expands into spare space, using 2–10 cells by default, capped by `maxUsageBarCells`. Smaller caps and very narrow terminals may show fewer cells or only the reset label.
- **Colors:** green below 85%, amber from 85%, red from 92%.
- **Cached data:** dim after a refresh failure or when its reset time has passed.
- Reset: local `↻HH:mm` through 24 hours; whole days/hours above 24 hours (`↻1d8h`); whole days above 10 days (`↻12d`). Remaining durations round down. No reset reported means bar only.
- Shows the shortest available usage window, unless a quota is exhausted. Exhausted quotas take priority; when several are exhausted, shows the latest known reset. Missing credentials, unsupported/local models, or absent limits hide the usage bar. Custom proxy endpoints are not polled.
- Virtual/routed models show model and context usage, but no subscription bar.

#### Supported subscriptions

Uses your existing Pi login; ordinary Claude API keys do not expose subscription usage.

*Authenticated endpoints remain unverified live; see [verification limits](https://github.com/Ryu-CZ/pi-minimal-footer/blob/main/VISION.md).*

Supported services:
 - **ChatGPT (OpenAI sign-in)**
 - **OpenAI Codex**
 - **Claude OAuth**
 - **GitHub Copilot**
 - **Gemini CLI**
 - **MiniMax**
 - **Kimi Coding**
 - **OpenCode Go**

Ordinary OpenAI API keys (`sk-…`) cannot query ChatGPT subscription usage.

### Extension statuses

Provided by other extensions; hidden with `showStatuses: false`. Narrow terminals may shorten or omit them.

The footer adds one status of its own: `rate limited · retry in 20s`. It appears when a provider answers 429 and goes away when the wait ends or the next response is not a 429. The countdown is an estimate from the `retry-after` header, and a rate limit does not mean your quota is used up.

Only one footer extension can be active. For plugin integration, see [VISION.md](https://github.com/Ryu-CZ/pi-minimal-footer/blob/main/VISION.md#plugin-integration).

## Integrations

Other extensions can control footer visibility, subscription usage, estimated cost, and compact mode for the current session without changing your saved settings. New sessions and `/reload` restore your preferences.

For extension authors: [integration guide](https://github.com/Ryu-CZ/pi-minimal-footer/blob/main/VISION.md#session-only-footer-control).

## Development & design

Install from source:

```bash
pi install git:github.com/Ryu-CZ/pi-minimal-footer
```

Developer guide: [VISION.md](https://github.com/Ryu-CZ/pi-minimal-footer/blob/main/VISION.md). Release history: [CHANGELOG.md](CHANGELOG.md).

## Credits

Provider usage-fetching and parsing logic **copied and adapted from [Can Celik (@ogulcancelik)'s pi-minimal-footer](https://pi.dev/packages/@ogulcancelik/pi-minimal-footer)**. Upstream MIT attribution is retained in [extensions/lib/LICENSE](extensions/lib/LICENSE).
