// App settings that work in any runtime (Node or Cloudflare Workers).
// `env` is process.env locally, or the Worker's env bindings on Cloudflare.
// See README.md -> "MOCK_MODE vs LIVE_MODE" for the AI settings.

import { parseModels, DEFAULT_WORKERS_AI_MODEL } from './ai/index.js';

export function toInt(value, fallback, min, max) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function buildAppConfig(env = {}) {
  const requested = String(env.SPARK_MODE || 'auto').toLowerCase();
  const sparkMode = ['auto', 'mock', 'live'].includes(requested) ? requested : 'auto';
  return {
    // Default "isolation risk" threshold in days. Families can change it on the dashboard.
    riskThresholdDays: toInt(env.RISK_THRESHOLD_DAYS, 7, 1, 60),
    sparkMode, // 'auto' | 'mock' | 'live'
    geminiApiKey: env.GEMINI_API_KEY || '',
    geminiBaseUrl: env.GEMINI_BASE_URL || undefined, // only used by tests / proxies
    // Tried in order; the next one is used when one is busy (comma-separated).
    geminiModels: parseModels(env.GEMINI_MODEL),
    // The backup when every Gemini model fails: Cloudflare Workers AI, through the
    // Worker's AI binding (wrangler.jsonc). Only on Cloudflare; never needs a key.
    workersAi: typeof env.AI?.run === 'function' ? env.AI : null,
    workersAiModel: env.WORKERS_AI_MODEL || DEFAULT_WORKERS_AI_MODEL,
    // [v2 translate] AI translations per day (Indiana calendar day): per account, and for everyone together.
    translateDailyPerAccount: toInt(env.TRANSLATE_DAILY_PER_ACCOUNT, 30, 0, 10000),
    translateDailyTotal: toInt(env.TRANSLATE_DAILY_TOTAL, 300, 0, 100000),
    // Demo helpers, both off unless asked for (docs/setup.md, "Showing the demo"):
    // a one-click coordinator sign-in for a laptop you are presenting from, and
    // fresh demo data every so many hours so the story's dates never go stale.
    demoCoordinatorButton: ['1', 'true', 'yes'].includes(String(env.DEMO_COORDINATOR_BUTTON || '').toLowerCase()),
    demoAutoResetHours: toInt(env.DEMO_AUTO_RESET_HOURS, 0, 0, 24 * 30),
  };
}
