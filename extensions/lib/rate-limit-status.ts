const MAX_SECONDS = 3600;
const TICK_MS = 1000;

type SetStatus = (text: string | undefined) => void;

/** Seconds from a `retry-after` header (delay or HTTP date), or undefined when unusable. */
export function parseRetryAfterSeconds(headers: Record<string, string>, now = Date.now()): number | undefined {
  const name = Object.keys(headers).find((key) => key.toLowerCase() === "retry-after");
  const value = name ? (headers[name] ?? "").trim() : "";
  const seconds = /^\d+$/.test(value) ? Number(value) : Math.ceil((Date.parse(value) - now) / 1000);
  return seconds >= 1 ? Math.min(seconds, MAX_SECONDS) : undefined;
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
    const seconds = parseRetryAfterSeconds(headers);
    if (seconds === undefined) return show("rate limited");
    let remaining = seconds;
    show(`rate limited · retry in ${remaining}s`);
    timer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) return clear();
      show(`rate limited · retry in ${remaining}s`);
    }, TICK_MS);
    timer.unref?.();
  };

  return { start, clear };
}
