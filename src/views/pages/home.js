// Home, "How the AI works", demo reset, and error pages.
import { seasonOf } from '../../sparks/mock.js';

import { html, daysAgoText, formatDateTime } from '../html.js';
import { statusBadge, trendBadge, banner, backLink, emptyState, tx, many } from '../components.js';
import { COMMUNITY } from '../../community.js';
import { attentionBreakdown, attentionReason } from '../../risk.js';
import { t } from '../../i18n/index.js'; // [v2 i18n]
import { porchStreet } from '../porch.js';
import { buildUserMessage } from '../../sparks/live.js';

// One short reason per senior on the Needs attention list (the same rule as /attention).
function attentionRowText(r) {
  switch (attentionReason(r)) {
    case 'needs_match': return t('core.home.row.needsMatch');
    case 'at_risk': return t(many(r.daysSince, 'core.home.row.atRisk'), { n: r.daysSince });
    case 'concern': return t('core.attention.reason.concern'); // [care]
    case 'asked': return t('core.attention.reason.asked', { when: daysAgoText(r.asked.days) }); // [care]
    case 'dropping': return t('core.home.row.dropping', { recent: r.trend.recent, previous: r.trend.previous });
    default: return t(many(r.missedRecently, 'core.home.row.missed'), { n: r.missedRecently });
  }
}

// `attention`: the seniors on the Needs attention list (needsAttention() in src/risk.js).
// `summary`: every senior's assessment, for the street. `demoAge`: when the
// demo story was last started over ({ seededAt, days }).
export function homePage({ stats, attention, summary = [], demoAge = null, justLit = null }) {
  const { town, county } = COMMUNITY;
  const breakdown = attentionBreakdown(attention);
  return html`
    <p class="eyebrow">${tx('core.home.eyebrow', { town, county })}</p>
    <div class="page-head">
      <h1 id="today-heading">${tx('core.home.today')}</h1>
      <p class="page-actions">
        <a class="button" href="/admin/attention">${tx('core.home.attention.open')}</a>
        <a class="button button-secondary" href="/admin/dashboard">${tx('core.home.openDashboard')}</a>
      </p>
    </div>

    ${porchStreet({ assessments: summary, justLit, linkBase: '/admin/dashboard' })}

    <section class="summary-tiles" aria-labelledby="today-heading">
      <div class="tile"><p class="tile-value">${stats.seniors}</p><p class="tile-label">${tx(many(stats.seniors, 'core.home.tile.seniors'))}</p></div>
      <div class="tile"><p class="tile-value">${stats.activeMatches}</p><p class="tile-label">${tx(many(stats.activeMatches, 'core.home.tile.matched'))}</p></div>
      <div class="tile"><p class="tile-value">${stats.checkInsThisWeek}</p><p class="tile-label">${tx(many(stats.checkInsThisWeek, 'core.home.tile.checkIns'))}</p></div>
      <div class="tile${stats.flagged ? ' tile-at_risk' : ''}">
        <p class="tile-value">${stats.flagged}</p>
        <p class="tile-label">${tx(many(stats.flagged, 'core.home.tile.flagged'))}</p>
        ${breakdown ? html`<p class="tile-detail">${breakdown}</p>` : ''}
      </div>
    </section>

    ${attention.length
      ? html`
      <section class="panel notice-panel" aria-labelledby="attention-heading">
        <h2 id="attention-heading">${tx(many(attention.length, 'core.home.attention.count'), { n: attention.length })}</h2>
        <p>${breakdown}.</p>
        <ul class="plain-list">
          ${attention.map(
            (r) => html`<li>${statusBadge(r.status, r.info)} ${trendBadge(r.trend)} <a href="/seniors/${r.senior.id}">${r.senior.name}</a>: ${attentionRowText(r)}</li>`
          )}
        </ul>
        <p class="button-row">
          <a class="button button-secondary print-url" href="/admin/attention">${tx('core.home.attention.open')}</a>
          <a class="button button-secondary" href="/admin/dashboard">${tx('core.home.openDashboard')}</a>
        </p>
      </section>`
      : html`
      <section class="panel" aria-labelledby="attention-heading">
        <h2 id="attention-heading">${tx('core.home.attention.heading')}</h2>
        ${emptyState(html`<p><strong>${tx('core.home.attention.noneTitle')}</strong> ${tx('core.home.attention.noneText')}</p>
          <p><a href="/admin/dashboard">${tx('core.home.attention.seeDashboard')}</a></p>`)}
      </section>`}

    <section aria-labelledby="loop-heading">
      <h2 id="loop-heading" class="section-heading">${tx('core.home.loop.heading')}</h2>
      <ol class="loop" role="list">
        <li class="loop-step">
          <h3><span class="loop-number" aria-hidden="true">1</span> ${tx('core.home.loop.match')}</h3>
          <p>${tx('core.home.loop.matchText')}</p>
        </li>
        <li class="loop-step">
          <h3><span class="loop-number" aria-hidden="true">2</span> ${tx('core.home.loop.connect')}</h3>
          <p>${tx('core.home.loop.connectText')}</p>
        </li>
        <li class="loop-step">
          <h3><span class="loop-number" aria-hidden="true">3</span> ${tx('core.home.loop.spark')}</h3>
          <p>${tx('core.home.loop.sparkText')}</p>
        </li>
        <li class="loop-step">
          <h3><span class="loop-number" aria-hidden="true">4</span> ${tx('core.home.loop.watch')}</h3>
          <p>${tx('core.home.loop.watchText')}</p>
        </li>
      </ol>
    </section>

    <section class="panel explain demo-panel" aria-labelledby="demo-heading">
      <h2 id="demo-heading">${tx('core.home.demo.heading')}</h2>
      ${demoAge
        ? demoAge.days > 1
          ? banner({ kind: 'warning', text: t('core.home.demo.stale', { when: daysAgoText(demoAge.days) }) })
          : html`<p>${tx('core.home.demo.fresh', { when: formatDateTime(demoAge.seededAt) })}</p>`
        : ''}
      <p class="button-row">
        <a class="button button-secondary" href="/tour">${tx('core.home.tourButton')} <span aria-hidden="true">→</span></a>
        <a class="button button-secondary" href="/admin/demo/reset">${tx('core.home.demo.reset')}</a>
      </p>
    </section>`;
}

// The fields PorchLight sends when it asks for conversation sparks, in the
// order src/sparks/live.js writes them. /about-ai and /safety both print this
// one list, so the two pages can never disagree.
export const SPARK_FIELDS_SENT = ['name', 'town', 'interests', 'aboutMe', 'days', 'type', 'date', 'language'];
export const sentList = () => html`<ul class="plain-list">${SPARK_FIELDS_SENT.map((f) => html`<li>${t(`core.about.sent.${f}`)}</li>`)}</ul>`;

// A made-up senior, to show the exact lines the AI is given (never a real person's).
const EXAMPLE_INPUT = {
  name: 'Hal', town: 'Carmel', interests: ['basketball', 'history', 'veterans', 'cars', 'games'],
  aboutMe: 'Army veteran who ran a hardware store on Main Street for 35 years. Lifelong Indiana basketball fan. Widowed in 2024 and misses having someone to talk sports with.',
  daysSince: 12, lastContactType: 'visit', contactMethod: 'visit',
};

// `lastFallback`: set when LIVE mode is on but the most recent request fell
// back to the offline ideas ({ reason }), so this page never says "Live" while
// sparks are actually coming from the built-in ideas.
export function aboutAiPage({ modeInfo, model, backupModel = null, lastFallback = null, limits = null, now = new Date() }) {
  const live = modeInfo.effective === 'live';
  const fellBack = live && lastFallback;
  return html`
    ${backLink('/', t('core.back.home'))}
    <h1>${tx('core.about.title')}</h1>
    <p class="lead">${tx('core.about.lead')}</p>
    <section class="panel ${live && !fellBack ? 'mode-panel-live' : 'mode-panel-mock'}" aria-labelledby="mode-heading">
      <h2 id="mode-heading">${tx('core.about.rightNow', { mode: t(fellBack ? 'core.about.mode.fellBack' : live ? 'core.about.mode.live' : 'core.about.mode.offline') })}</h2>
      ${fellBack
        ? html`<p>${tx('core.about.fellBack', { reason: lastFallback.reason })}</p>`
        : ''}
      <p class="muted">${tx('core.about.technical', { reason: modeInfo.reason })}</p>
      ${modeInfo.warning ? banner({ kind: 'warning', text: modeInfo.warning }) : ''}
    </section>
    <section class="panel" aria-labelledby="what-heading">
      <h2 id="what-heading">${tx('core.about.what.heading')}</h2>
      <p>${tx('core.about.what.why')}</p>
      <p>${tx('core.about.what.labeled')}</p>
      <h3>${tx('core.about.sent.heading')}</h3>
      ${sentList()}
      <h3>${tx('core.about.example.heading')}</h3>
      <p>${tx('core.about.example.intro')}</p>
      <pre class="ai-example" lang="en" dir="ltr" tabindex="0" aria-label="${t('core.about.example.heading')}">${buildUserMessage({ ...EXAMPLE_INPUT, now, season: seasonOf(now) })}</pre>
      <h3>${tx('core.about.offline.heading')}</h3>
      <p>${tx('core.about.offline.text', { town: COMMUNITY.town })}</p>
      <h3>${tx('core.about.live.heading')}</h3>
      <p>${tx('core.about.live.text', { model })}</p>
      ${backupModel ? html`<p>${tx('core.about.live.backup', { model: backupModel })}</p>` : ''}
    </section>
    <section class="panel" aria-labelledby="translate-heading">
      <h2 id="translate-heading">${tx('core.about.translate.heading')}</h2>
      <p>${tx('core.about.translate.text')}</p>
      ${limits ? html`<p>${tx('core.about.translate.limits', { perAccount: limits.perAccount, total: limits.total })}</p>` : ''}
    </section>
    <section class="panel" aria-labelledby="fallback-heading">
      <h2 id="fallback-heading">${tx('core.about.fallback.heading')}</h2>
      <p>${tx('core.about.fallback.text')}</p>
    </section>
    <section class="panel" aria-labelledby="never-heading">
      <h2 id="never-heading">${tx('core.about.neverSees.heading')}</h2>
      <p>${tx('core.about.neverSees.text')}</p>
      <h3>${tx('core.about.neverDecides.heading')}</h3>
      <p>${tx('core.about.neverDecides.text')}</p>
    </section>
    <section class="panel explain" aria-labelledby="future-heading">
      <h2 id="future-heading">${tx('core.about.future.heading')}</h2>
      <p>${tx('core.about.future.intro')}</p>
      <ul class="plain-list">
        <li>${tx('core.about.future.languages')}</li>
        <li>${tx('core.about.future.voice')}</li>
        <li>${tx('core.about.future.privacy')}</li>
      </ul>
      <p><strong>${tx('core.about.future.never')}</strong></p>
    </section>`;
}

export function resetConfirmPage() {
  return html`
    ${backLink('/tour', t('core.back.tour'))}
    <h1>${tx('core.reset.title')}</h1>
    <p class="lead">${tx('core.reset.lead')}</p>
    ${banner({ kind: 'warning', text: t('core.reset.warning') })}
    <form method="post" action="/admin/demo/reset" class="button-row">
      <button type="submit" class="button button-danger">${tx('core.reset.confirm')}</button>
      <a class="button button-secondary" href="/">${tx('core.reset.cancel')}</a>
    </form>`;
}

// What to do next, by kind of error, so an error page is never a dead end.
// [v2 i18n] Catalog keys, read when the page is drawn.
const ERROR_HELP = {
  400: { title: 'core.error.didNotWork', help: 'core.error.help400' },
  404: { title: 'core.error.notFound', help: 'core.error.help404' },
  409: { title: 'core.error.didNotWork', help: 'core.error.help409' },
  413: { title: 'core.error.tooMuch', help: 'core.error.help413' },
};

export function errorPage({ status, message, staff = false }) {
  const spec = ERROR_HELP[status] || { title: 'core.error.wentWrong', help: 'core.error.helpOther' };
  return html`
    <h1>${t(spec.title)}</h1>
    ${banner({ kind: 'error', text: message, role: 'alert' })}
    <p>${t(spec.help)}</p>
    <p class="button-row">
      <a class="button" href="/">${tx('core.error.goHome')}</a>
      ${staff ? html`<a class="button button-secondary" href="/admin/attention">${tx('core.error.openAttention')}</a>
      <a class="button button-secondary" href="/contacts">${tx('core.error.openContacts')}</a>` : ''}
      <a class="button button-secondary" href="/tour">${tx('core.error.openTour')}</a>
    </p>`;
}
