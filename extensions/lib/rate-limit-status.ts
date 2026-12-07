const MAX_SECONDS = 3600;
const TICK_MS = 1000;

type SetStatus = (text: string | undefined) => void;

function parseRetryAfterMs(headers: Record<string, string>, now: number): number | undefined {
  const name = Object.keys(headers).find((key) => key.toLowerCase() === "retry-after");
  const value = name ? (headers[name] ?? "").trim() : "";
  const ms = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now;
  return ms > 0 ? Math.min(ms, MAX_SECONDS * 1000) : undefined;
}

/** Seconds from a `retry-after` header (delay or HTTP date), or undefined when unusable. */
export function parseRetryAfterSeconds(headers: Record<string, string>, now = Date.now()): number | undefined {
  const ms = parseRetryAfterMs(headers, now);
  return ms === undefined ? undefined : Math.ceil(ms / 1000);
}

/** Temporary "rate limited" status. A delay is only an estimate: Pi does not report its real retry time. */
export function createRateLimitStatus(setStatus: SetStatus) {
  let timer: ReturnType<typeof setInterval> | undefined;
  let shown = false;

  const show = (text: string | undefined) => {
    shown = text !== undefined;
    setStatus(text);
  };

  const clear = () => {
    clearInterval(timer);
    timer = undefined;
    if (shown) show(undefined);
  };

  const start = (headers: Record<string, string>) => {
    clearInterval(timer);
    const now = Date.now();
    const ms = parseRetryAfterMs(headers, now);
    if (ms === undefined) return show("rate limited");
    const deadline = now + ms;
    show(`rate limited · retry in ${Math.ceil(ms / 1000)}s`);
    timer = setInterval(() => {
      const remaining = Math.ceil((deadline - Date.now()) / 1000);
      if (remaining <= 0) return clear();
      show(`rate limited · retry in ${remaining}s`);
    }, TICK_MS);
    timer.unref?.();
  };

  return { start, clear };
}
