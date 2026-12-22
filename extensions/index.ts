/**
 * Minimal footer — replaces pi's default footer with a clean status line:
 *
 *   ~/path/to/dir   main        status1  status2  sonnet · 12k/128k · [⣿⣶⠀⠀⠀]↻16:40
 *
 * Settings are persisted in the agent directory (usually ~/.pi/agent)
 * settings.json under "minFooter".
 *
 * Commands:
 *   /minfooter          — toggle on/off
 *   /minfooter on|off   — force state
 */

import type { ExtensionAPI, ExtensionContext, Theme } from "@earendil-works/pi-coding-agent";
import { sep } from "node:path";
import { homedir } from "node:os";
import { BASE_BAR_CELLS, MAX_BAR_CELLS, UsageLimits } from "./lib/usage-limits.js";
import { readConfig, writeEnabled, type FooterSettings } from "./lib/footer-settings.js";
import { buildLine, type LineParts } from "./lib/footer-layout.js";
import { GitStatus } from "./lib/git-status.js";
import { sessionCost } from "./lib/session-cost.js";
import { CompactEditorController } from "./lib/compact-editor.js";
import { createRateLimitStatus } from "./lib/rate-limit-status.js";

// ── Formatting helpers ────────────────────────────────────────────────

function formatPercentage(tokens: number | null | undefined, contextWindow: number): string {
  if (tokens == null || contextWindow <= 0) return "?";
  return `${(tokens / contextWindow * 100).toFixed(1)}%`;
}

function formatSize(n: number | null | undefined): string {
  if (n == null) return "?";
  const kilos = n / 1_000;
  if (n === 0 || n >= 10_000) return `${Math.round(kilos)}k`;
  const rounded = Number(kilos.toPrecision(2));
  const decimals = Math.min(3, Math.max(0, 1 - Math.floor(Math.log10(rounded))));
  return `${rounded.toFixed(decimals)}k`;
}

/** Abbreviate only an exact home match or a boundary-prefixed child path. */
function abbreviateHome(p: string, home: string): string {
  if (p === home) return "~";
  if (p.startsWith(home + sep)) return "~" + p.slice(home.length);
  return p;
}

// ── State ─────────────────────────────────────────────────────────────

interface FooterState {
  cwd: string;
  provider: string;
  model: string;
  thinking: string;
  context: string;
  contextColor: "dim" | "warning" | "error";
  cost?: string | null;
}

const RATE_LIMIT_STATUS_KEY = "minfooter-rate-limit";

/** Pi ships one theme color per thinking level. */
const THINKING_COLORS = {
  off: "thinkingOff",
  minimal: "thinkingMinimal",
  low: "thinkingLow",
  medium: "thinkingMedium",
  high: "thinkingHigh",
  xhigh: "thinkingXhigh",
  max: "thinkingMax",
} as const;

/** Provider prefix, model id, and thinking level share one protected model field. */
function renderModel(theme: Theme, state: FooterState, config: FooterSettings): string {
  if (!config.showModel) return "";
  const provider = config.showProvider && state.provider ? theme.fg("dim", `${state.provider}/`) : "";
  // "off" keeps Pi's own wording while still taking that level's color.
  const level = state.thinking;
  const label = level === "off" ? "thinking off" : level;
  const thinking = config.showThinking && label
    ? theme.fg(THINKING_COLORS[level as keyof typeof THINKING_COLORS] ?? "dim", ` ${label}`)
    : "";
  return provider + theme.bold(state.model) + thinking;
}

function updateState(ctx: ExtensionContext, state: FooterState, config: FooterSettings, git: GitStatus, settings: ReturnType<ExtensionAPI["getSettings"]>, thinkingLevel: string): void {
  const cwd = ctx.cwd ?? process.cwd();
  state.cwd = cwd;
  git.setCwd(cwd);
  state.cost = sessionCost(ctx);
  state.provider = ctx.model?.provider ?? "";
  state.model = ctx.model?.id ?? "no-model";
  // Pi reports a level for every model; only reasoning models show one.
  state.thinking = ctx.model?.reasoning === true ? thinkingLevel : "";
  const usage = ctx.getContextUsage();
  state.contextColor = "dim";
  if (usage) {
    const compaction = settings.compaction;
    const modelKey = ctx.model ? `${ctx.model.provider}/${ctx.model.id}` : undefined;
    const reserve = (modelKey ? compaction?.modelOverrides?.[modelKey]?.reserveTokens : undefined)
      ?? compaction?.reserveTokens ?? 16384;
    const trigger = usage.contextWindow - reserve;
    if (usage.tokens != null && trigger > 0) {
      const ratio = usage.tokens / trigger;
      state.contextColor = ratio >= 0.92 ? "error" : ratio >= 0.85 ? "warning" : "dim";
    }
    const fTokens = config.contextAsPercentage === true
      ? formatPercentage(usage.tokens, usage.contextWindow)
      : formatSize(usage.tokens);
    const fWindow = formatSize(usage.contextWindow);
    state.context = `${fTokens}/${fWindow}`;
  } else {
    state.context = "?";
  }
}

/** Read only the newest assistant response on the active branch for the selected model. */
function lastResponseModel(ctx: ExtensionContext): string | undefined {
  if (!ctx.model) return undefined;

  const branch = ctx.sessionManager.getBranch();
  for (let i = branch.length - 1; i >= 0; i--) {
    const entry = branch[i];
    if (!entry || entry.type !== "message" || entry.message.role !== "assistant") continue;
    const response = entry.message;
    if (response.provider !== ctx.model.provider || response.model !== ctx.model.id) return undefined;

    const reportedModelId = response.responseModel;
    if (typeof reportedModelId !== "string") return undefined;
    if (/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(reportedModelId)) return undefined;
    const concreteModelId = reportedModelId.trim();
    if (!concreteModelId || concreteModelId === ctx.model.id) return undefined;
    return concreteModelId;
  }
  return undefined;
}

// ── Extension ─────────────────────────────────────────────────────────

export default function (pi: ExtensionAPI) {
  let config = readConfig();
  let enabled = config.enabled !== false;
  let usageEnabledOverride: boolean | undefined;
  let costEnabledOverride: boolean | undefined;
  let compactEnabledOverride: boolean | undefined;
  let currentCtx: ExtensionContext | undefined;
  // Which Radius credits paid for the latest successful response, and for which model.
  let creditPool: { provider: string; model: string; label: "sub" | "payg" } | undefined;
  const state: FooterState = { cwd: process.cwd(), provider: "", model: "no-model", thinking: "", context: "?", contextColor: "dim" };
  const git = new GitStatus(state.cwd);
  let requestRender: (() => void) | null = null;
  let disposeFooter: (() => void) | null = null;
  const rateLimitStatus = createRateLimitStatus((text) => currentCtx?.ui.setStatus(RATE_LIMIT_STATUS_KEY, text));
  const usageLimits = new UsageLimits(() => requestRender?.());
  const compactEditor = new CompactEditorController();
  // Footer replacement must retain the editor to avoid resetting draft editing state.
  let reinstallingFooter = false;

  function selectUsage(ctx: ExtensionContext): void {
    // The preference may remain enabled after another extension replaces our footer.
    // Poll only while we own a live renderer, or model changes can resurrect hidden requests.
    usageLimits.select(ctx, enabled && (usageEnabledOverride ?? (config.showUsage !== false)) && disposeFooter !== null);
  }

  // Only read the level when it is displayed: the getter is a host call, and
  // keeping it behind the setting leaves non-users untouched.
  function readThinkingLevel(): string {
    return config.showThinking ? pi.getThinkingLevel() : "";
  }

  function install(ctx: ExtensionContext): void {
    updateState(ctx, state, config, git, pi.getSettings(), readThinkingLevel());
    if (ctx.mode !== "tui") { usageLimits.stop(); return; }

    if (!enabled) {
      usageLimits.stop();
      if (disposeFooter) ctx.ui.setFooter(undefined);
      return;
    }

    reinstallingFooter = true;
    try {
      ctx.ui.setFooter((tui, theme, footerData) => {
        // Branch changes are Pi's invalidation signal; refresh the async Git
        // divergence separately because footer rendering must remain synchronous.
        const request = () => {
          if (requestRender === request) tui.requestRender();
        };
        requestRender = request;
        const unsub = footerData.onBranchChange(() => {
          if (requestRender !== request) return;
          void git.refresh().then(request);
          request();
        });
        let disposed = false;
        const dispose = () => {
          if (disposed) return;
          disposed = true;
          unsub();
          // A superseded renderer must not stop its replacement's background work.
          if (disposeFooter === dispose) {
            compactEditor.deactivate();
            if (!reinstallingFooter) compactEditor.dispose();
            git.stop();
            requestRender = null;
            usageLimits.stop();
            disposeFooter = null;
          }
        };
        disposeFooter = dispose;
        git.start(config, request);

        const renderLine = (width: number, borderColor?: LineParts["borderColor"]): string => {
          const statuses = config.showStatuses
            ? [...footerData.getExtensionStatuses().values()].map((s) => s.replace(/[\r\n\t]/g, " ")).filter((s) => s.trim())
            : [];
          const branch = config.showGitBranch ? footerData.getGitBranch() : null;
          const branchText = branch ? ` ${branch}${git.dirty ? "*" : ""}${git.sync}` : "";
          const gitText = git.highlighted ? theme.bold(branchText) : branchText;
          const separatorColor = borderColor ?? ((text: string) => theme.fg(THINKING_COLORS[pi.getThinkingLevel()], text));
          const statusSeparator = config.powerlineSeparator ? separatorColor("  ") : " ";
          const line = buildLine({
            width,
            path: config.showPath ? abbreviateHome(state.cwd, homedir()) : "",
            pathColor: (text) => theme.fg("dim", text),
            statuses: statuses.map((status) => theme.fg("dim", status)).join(statusSeparator),
            // Pulse weight independently of the existing divergence color.
            branch: branchText ? theme.fg(git.sync ? "text" : "dim", gitText) : "",
            model: renderModel(theme, state, config),
            context: config.showContext ? theme.fg(state.contextColor, theme.bold(state.context)) : "",
            usage: (available, maxCells = BASE_BAR_CELLS) => {
              if ((usageEnabledOverride ?? (config.showUsage !== false)) && usageLimits.hasUsage()) {
                return usageLimits.line(available, theme, maxCells);
              }
              if (!(costEnabledOverride ?? (config.showCost !== false)) || !state.cost) return null;
              const billed = creditPool?.provider === state.provider && creditPool.model === state.model
                ? `${state.cost} (${creditPool.label})` : state.cost;
              // A narrow footer keeps the amount and drops the label.
              const cost = billed.length <= available ? billed : state.cost;
              return cost.length <= available ? theme.fg("dim", cost) : null;
            },
            statusSeparator,
            separatorColor,
            locationSeparator: config.powerlineSeparator ? separatorColor("  ") : " ",
            maxUsageBarCells: config.maxUsageBarCells ?? MAX_BAR_CELLS,
            borderColor,
          });
          return line;
        };
        if (compactEnabledOverride ?? (config.compactEditor === true)) compactEditor.install(ctx.ui, renderLine);
        else compactEditor.dispose();
        return {
          render(width: number): string[] {
            return compactEditor.isActive() ? [] : [renderLine(width)];
          },
          invalidate(): void {},
          dispose,
        };
      });
    } finally {
      reinstallingFooter = false;
    }
    selectUsage(ctx);
  }

  /** Gate active work on a live footer so passive state updates cannot resurrect hidden Git queries. */
  function refreshFooter(): void {
    if (disposeFooter === null) return;
    void git.refresh().then(() => requestRender?.());
    requestRender?.();
  }

  function refresh(ctx: ExtensionContext): void {
    updateState(ctx, state, config, git, pi.getSettings(), readThinkingLevel());
    refreshFooter();
  }

  // ── Lifecycle events (passive; no footer re-install) ────────────────

  pi.events.on("pi-minimal-footer:set-enabled", (data) => {
    if (!currentCtx || typeof data !== "object" || data === null ||
        !("enabled" in data) || typeof data.enabled !== "boolean") return;
    if (enabled === data.enabled && (!enabled || disposeFooter !== null)) return;
    enabled = data.enabled;
    config = readConfig();
    install(currentCtx);
    refreshFooter();
  });

  pi.events.on("pi-minimal-footer:set-usage-enabled", (data) => {
    if (!currentCtx || typeof data !== "object" || data === null ||
        !("enabled" in data) || (typeof data.enabled !== "boolean" && data.enabled !== null)) return;
    const override = data.enabled ?? undefined;
    if (usageEnabledOverride === override) return;
    usageEnabledOverride = override;
    selectUsage(currentCtx);
    requestRender?.();
  });

  pi.events.on("pi-minimal-footer:set-cost-enabled", (data) => {
    if (!currentCtx || typeof data !== "object" || data === null ||
        !("enabled" in data) || (typeof data.enabled !== "boolean" && data.enabled !== null)) return;
    const override = data.enabled ?? undefined;
    if (costEnabledOverride === override) return;
    costEnabledOverride = override;
    requestRender?.();
  });

  pi.events.on("pi-minimal-footer:set-compact-enabled", (data) => {
    if (!currentCtx || typeof data !== "object" || data === null ||
        !("enabled" in data) || (typeof data.enabled !== "boolean" && data.enabled !== null)) return;
    const override = data.enabled ?? undefined;
    if (compactEnabledOverride === override) return;
    const wasCompact = compactEnabledOverride ?? (config.compactEditor === true);
    compactEnabledOverride = override;
    if (wasCompact === (compactEnabledOverride ?? (config.compactEditor === true))) return;
    if (!enabled || disposeFooter === null) return;
    install(currentCtx);
    refreshFooter();
  });

  pi.on("session_start", async (_event, ctx) => {
    compactEnabledOverride = undefined;
    usageEnabledOverride = undefined;
    costEnabledOverride = undefined;
    creditPool = undefined;
    currentCtx = ctx;
    config = readConfig();
    enabled = config.enabled !== false;
    usageLimits.stop();
    install(ctx);
    refreshFooter();
  });

  pi.on("input", (_event, ctx) => {
    refresh(ctx);
  });

  pi.on("model_select", async (_event, ctx) => {
    selectUsage(ctx);
    refresh(ctx);
  });

  pi.on("thinking_level_select", async (_event, ctx) => {
    refresh(ctx);
  });

  pi.on("after_provider_response", (event, ctx) => {
    if (ctx.model) usageLimits.headers(ctx.model.provider, event.headers);
    if (event.status === 429) rateLimitStatus.start(event.headers);
    else rateLimitStatus.clear();
    if (event.status >= 200 && event.status < 300) {
      const pool = ctx.model?.api === "pi-messages" ? event.headers["x-radius-credit-pool"] : undefined;
      creditPool = ctx.model && (pool === "plan" || pool === "payg")
        ? { provider: ctx.model.provider, model: ctx.model.id, label: pool === "plan" ? "sub" : "payg" }
        : undefined;
      requestRender?.();
    }
  });

  pi.on("provider_stream_event", (event) => {
    usageLimits.stream(event.provider, event.model, event.data);
  });

  pi.on("turn_end", async (_event, ctx) => {
    refresh(ctx);
  });

  pi.on("agent_settled", async (_event, ctx) => {
    rateLimitStatus.clear();
    refresh(ctx);
  });

  pi.on("session_compact", async (_event, ctx) => {
    refresh(ctx);
  });

  pi.on("session_tree", async (_event, ctx) => {
    refresh(ctx);
  });

  pi.on("session_shutdown", async () => {
    rateLimitStatus.clear();
    compactEnabledOverride = undefined;
    usageEnabledOverride = undefined;
    costEnabledOverride = undefined;
    currentCtx = undefined;
    usageLimits.stop();
    disposeFooter?.();
  });

  // ── Command ─────────────────────────────────────────────────────────

  pi.registerCommand("minfooter", {
    description: "Toggle minimal footer or show status",
    handler: async (args, ctx) => {
      args = args.trim();
      if (args === "status") {
        const owned = disposeFooter !== null;
        const usageEnabled = usageEnabledOverride ?? (config.showUsage !== false);
        const costEnabled = costEnabledOverride ?? (config.showCost !== false);
        const responseModel = lastResponseModel(ctx);
        ctx.ui.notify([
          `Footer: ${enabled ? "enabled" : "disabled"}`,
          `Ownership: ${owned ? "owned" : "not owned"}`,
          `Layout: ${owned ? compactEditor.isActive() ? "compact" : "normal" : "inactive"}`,
          `Compact requested: ${(compactEnabledOverride ?? config.compactEditor) ? "yes" : "no"}`,
          `Usage: ${!usageEnabled ? "disabled" : !owned ? "inactive (footer not owned)" : usageLimits.status()}`,
          `Cost: ${costEnabled ? "enabled (fallback)" : "disabled"}`,
          ...(responseModel ? [`Last response model: ${responseModel}`] : []),
          `Display: ${(["showPath", "showStatuses", "showModel", "showProvider", "showThinking", "showContext",
            "contextAsPercentage", "powerlineSeparator", "maxUsageBarCells"] as const)
            .map((key) => `${key}=${config[key]}`).join(", ")}`,
          `Git: ${(["showGitBranch", "showGitDirty", "gitFetch", "gitRefreshSeconds", "gitFetchTimeoutSeconds"] as const)
            .map((key) => `${key}=${config[key]}`).join(", ")}`,
        ].join("\n"), "info");
        return;
      }
      if (args !== "" && args !== "on" && args !== "off") {
        ctx.ui.notify("Usage: /minfooter [on|off|status]", "warning");
        return;
      }
      if (args === "on") enabled = true;
      else if (args === "off") enabled = false;
      else enabled = !enabled;
      writeEnabled(enabled);
      config = readConfig();
      install(ctx);
      refreshFooter();
      ctx.ui.notify(`Minimal footer ${enabled ? "enabled" : "disabled"}`, "info");
    },
  });
}
