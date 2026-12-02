export interface TokenUsage {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite5m: number;
  cacheWrite1h: number;
}

/** USD per million tokens: [input, output, cache read]. Cache read defaults to 0.1x input when left out. */
export type Price = [number, number] | [number, number, number];
export type PriceTable = Record<string, Price>;

// Anthropic API list prices, keyed by a substring of the model id. The first matching key wins, so specific ids
// come before family fallbacks. Override with the nanometrics.claudePricing setting.
export const DEFAULT_PRICING: PriceTable = {
  'fable-5-2': [8, 40, 0.2],
  'mythos-5-2': [8, 40, 0.2],
  'fable-5-1': [10, 50, 0.25],
  'mythos-5-1': [10, 50, 0.25],
  fable: [10, 50],
  mythos: [10, 50],
  'opus-5-5': [4, 20, 0.2],
  'opus-5': [5, 25],
  'opus-4-8': [5, 25],
  'opus-4-7': [5, 25],
  'opus-4-6': [5, 25],
  'opus-4-5': [5, 25],
  'opus-4-1': [15, 75],
  'opus-4-2025': [15, 75],
  'sonnet-5-5': [2, 10, 0.1],
  'sonnet-5': [2, 10],
  'haiku-5-5': [0.1, 0.5],
  'haiku-4-5': [1, 5],
  '3-5-haiku': [0.8, 4],
  'haiku-3': [0.25, 1.25],
  'sonnet-4-6': [3, 15],
  'sonnet-4-5': [3, 15],
  // Other coding agents (Codex CLI, Gemini CLI): USD per 1M tokens, [input, output, cached input].
  'gpt-5-mini': [0.25, 2, 0.025],
  'gpt-5-nano': [0.05, 0.4, 0.005],
  'gpt-5-codex': [1.25, 10, 0.125],
  'gpt-5': [1.25, 10, 0.125],
  'gpt-4-1-mini': [0.4, 1.6, 0.1],
  'gpt-4-1': [2, 8, 0.5],
  'gpt-4o-mini': [0.15, 0.6, 0.075],
  'gpt-4o': [2.5, 10, 1.25],
  o4: [1.1, 4.4, 0.275],
  o3: [2, 8, 0.5],
  'gemini-2.5-pro': [1.25, 10, 0.31],
  'gemini-2.5-flash-lite': [0.1, 0.4, 0.025],
  'gemini-2.5-flash': [0.3, 2.5, 0.075],
  'gemini-3-pro': [2, 12, 0.2],
  'gemini-3-flash': [0.5, 3, 0.05],
  opus: [5, 25],
  sonnet: [3, 15],
  haiku: [1, 5]
};

// Prompt caching multipliers relative to the input price.
const CACHE_READ = 0.1;
const CACHE_WRITE_5M = 1.25;
const CACHE_WRITE_1H = 2;

// Claude Haiku 5.5 bills a request whose prompt exceeds 100k tokens at 5x every rate.
const LONG_PROMPT = { key: 'haiku-5-5', threshold: 100_000, factor: 5 };

export function emptyUsage(): TokenUsage {
  return { input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
}

export function totalTokens(u: TokenUsage): number {
  return u.input + u.output + u.cacheRead + u.cacheWrite5m + u.cacheWrite1h;
}

function num(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
}

/** Reads the `usage` object of a transcript message; returns null when there is none. */
export function parseUsage(raw: any): TokenUsage | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const created = num(raw.cache_creation_input_tokens);
  const split = raw.cache_creation;
  const w5 = num(split?.ephemeral_5m_input_tokens);
  const w1 = num(split?.ephemeral_1h_input_tokens);
  const hasSplit = w5 + w1 > 0;
  return {
    input: num(raw.input_tokens),
    output: num(raw.output_tokens),
    cacheRead: num(raw.cache_read_input_tokens),
    // Older transcripts only carry the combined figure; treat it as 5 minute writes.
    cacheWrite5m: hasSplit ? w5 : created,
    cacheWrite1h: hasSplit ? w1 : 0
  };
}

export function addUsage(into: TokenUsage, u: TokenUsage, sign = 1): void {
  into.input += sign * u.input;
  into.output += sign * u.output;
  into.cacheRead += sign * u.cacheRead;
  into.cacheWrite5m += sign * u.cacheWrite5m;
  into.cacheWrite1h += sign * u.cacheWrite1h;
}

function match(model: string, table: PriceTable): [string, Price] | null {
  const id = model.toLowerCase().replace(/\./g, '-');
  for (const [key, price] of Object.entries(table)) {
    if (id.includes(key.toLowerCase().replace(/\./g, '-'))) {
      return [key, price];
    }
  }
  return null;
}

export function priceFor(model: string, table: PriceTable = DEFAULT_PRICING): Price | null {
  return match(model, table)?.[1] ?? null;
}

/** Estimated USD cost of one message, or null when the model has no known price. */
export function costOf(u: TokenUsage, model: string, table: PriceTable = DEFAULT_PRICING): number | null {
  const found = match(model, table);
  if (!found) {
    return null;
  }
  const [key, [inPrice, outPrice, readPrice = inPrice * CACHE_READ]] = found;
  const prompt = u.input + u.cacheRead + u.cacheWrite5m + u.cacheWrite1h;
  const factor = key === LONG_PROMPT.key && prompt > LONG_PROMPT.threshold ? LONG_PROMPT.factor : 1;
  return factor * (
    u.input * inPrice +
    u.output * outPrice +
    u.cacheRead * readPrice +
    u.cacheWrite5m * inPrice * CACHE_WRITE_5M +
    u.cacheWrite1h * inPrice * CACHE_WRITE_1H
  ) / 1_000_000;
}

/** What cache reads saved compared with paying the full input price for the same tokens, or null when unpriced. */
export function cacheSavingsOf(u: TokenUsage, model: string, table: PriceTable = DEFAULT_PRICING): number | null {
  const found = match(model, table);
  if (!found) {
    return null;
  }
  const [key, [inPrice, , readPrice = inPrice * CACHE_READ]] = found;
  const prompt = u.input + u.cacheRead + u.cacheWrite5m + u.cacheWrite1h;
  const factor = key === LONG_PROMPT.key && prompt > LONG_PROMPT.threshold ? LONG_PROMPT.factor : 1;
  return factor * u.cacheRead * Math.max(0, inPrice - readPrice) / 1_000_000;
}

/** Accepts only well formed overrides, so a bad setting can't break the dashboard. Overrides are matched first. */
export function sanitizePricing(raw: unknown): PriceTable {
  const overrides: PriceTable = {};
  if (raw && typeof raw === 'object') {
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      if (
        key !== '__proto__' &&
        Array.isArray(value) &&
        (value.length === 2 || value.length === 3) &&
        value.every(v => typeof v === 'number' && v >= 0)
      ) {
        overrides[key] = value as Price;
      }
    }
  }
  return { ...overrides, ...Object.fromEntries(Object.entries(DEFAULT_PRICING).filter(([k]) => !(k in overrides))) };
}

export interface UsageBucket {
  tokens: number;
  cost: number;
}

interface Counted {
  usage: TokenUsage;
  cost: number | null;
  saved: number;
  model: string;
  day: string;
  time: number;
}

/** Local calendar day of an ISO timestamp, e.g. 2026-10-30, or '' when there is none. */
export function dayOf(timestamp: unknown): string {
  const t = typeof timestamp === 'string' ? Date.parse(timestamp) : NaN;
  if (!Number.isFinite(t)) {
    return '';
  }
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function bump(map: Map<string, UsageBucket>, key: string, tokens: number, cost: number) {
  if (!key) {
    return;
  }
  const b = map.get(key) ?? { tokens: 0, cost: 0 };
  b.tokens += tokens;
  b.cost += cost;
  map.set(key, b);
}

/**
 * Accumulates usage across a transcript as it grows. Claude Code writes one row per content block, all repeating
 * the same message id and usage, so each id is counted once and later rows replace earlier ones.
 */
export class UsageTracker {
  readonly usage = emptyUsage();
  cost: number | null = null;
  // What prompt caching saved, and usage split by model and by local day.
  saved = 0;
  readonly byModel = new Map<string, UsageBucket>();
  readonly byDay = new Map<string, UsageBucket>();
  private seen = new Map<string, Counted>();
  private priced = false;

  constructor(private pricing: PriceTable = DEFAULT_PRICING) {}

  setPricing(pricing: PriceTable) {
    this.pricing = pricing;
  }

  ingest(row: any): void {
    const msg = row?.message;
    if (row?.type !== 'assistant' || !msg) {
      return;
    }
    const usage = parseUsage(msg.usage);
    if (!usage) {
      return;
    }
    const id: string = msg.id ?? row.uuid ?? '';
    const previous = id ? this.seen.get(id) : undefined;
    if (previous) {
      addUsage(this.usage, previous.usage, -1);
      if (previous.cost !== null) {
        this.cost = (this.cost ?? 0) - previous.cost;
      }
      this.saved -= previous.saved;
      bump(this.byModel, previous.model, -totalTokens(previous.usage), -(previous.cost ?? 0));
      bump(this.byDay, previous.day, -totalTokens(previous.usage), -(previous.cost ?? 0));
    }
    const model = String(msg.model ?? '');
    const cost = costOf(usage, model, this.pricing);
    const saved = cacheSavingsOf(usage, model, this.pricing) ?? 0;
    // A previous row's day wins, so a message split over midnight stays on one day.
    const day = previous?.day || dayOf(row.timestamp);
    const time = previous?.time || Date.parse(row?.timestamp) || 0;
    addUsage(this.usage, usage);
    if (cost !== null) {
      this.cost = (this.cost ?? 0) + cost;
      this.priced = true;
    }
    this.saved += saved;
    bump(this.byModel, model, totalTokens(usage), cost ?? 0);
    bump(this.byDay, day, totalTokens(usage), cost ?? 0);
    if (id) {
      this.seen.set(id, { usage, cost, saved, model, day, time });
    }
  }

  /** Adds tokens per minute over the last `into.length` minutes to `into`, oldest first. */
  addPerMinute(into: number[], now: number): void {
    const n = into.length;
    for (const c of this.seen.values()) {
      const age = Math.floor((now - c.time) / 60_000);
      if (c.time && age >= 0 && age < n) {
        into[n - 1 - age] += totalTokens(c.usage);
      }
    }
  }

  /** Per minute over the last `n` minutes, oldest first: new tokens (input, output, cache writes), cache reads, cost. */
  addPerMinuteSplit(into: { fresh: number[]; cached: number[]; cost: number[] }, now: number): void {
    const n = into.fresh.length;
    for (const c of this.seen.values()) {
      const age = Math.floor((now - c.time) / 60_000);
      if (c.time && age >= 0 && age < n) {
        const i = n - 1 - age;
        into.cached[i] += c.usage.cacheRead;
        into.fresh[i] += totalTokens(c.usage) - c.usage.cacheRead;
        into.cost[i] += c.cost ?? 0;
      }
    }
  }

  /** Cost and tokens of messages whose timestamp falls in [from, to). Used to price one prompt and Claude's answer to it. */
  spendBetween(from: number, to: number): { cost: number; tokens: number } {
    let cost = 0;
    let tokens = 0;
    for (const c of this.seen.values()) {
      if (c.time >= from && c.time < to) {
        cost += c.cost ?? 0;
        tokens += totalTokens(c.usage);
      }
    }
    return { cost, tokens };
  }

  /** Total estimated cost, or null when no message had a known price. */
  get totalCost(): number | null {
    return this.priced && this.cost !== null ? Math.max(0, this.cost) : null;
  }
}

export function formatTokens(n: number): string {
  if (n >= 1_000_000_000) {
    return `${(n / 1_000_000_000).toFixed(n >= 10_000_000_000 ? 0 : 1)}B`;
  }
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  }
  if (n >= 1_000) {
    return `${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1)}k`;
  }
  return String(Math.round(n));
}

export function formatCost(usd: number | null): string {
  if (usd === null) {
    return '—';
  }
  return usd < 0.01 && usd > 0 ? '<$0.01' : `$${usd.toFixed(2)}`;
}
