// The porch light: PorchLight's own mark, drawn small and used as a picture of
// how connected a senior is. The logo is the data.
//
//   on    a lit doorway with a bright lantern    Connected
//   low   a dim doorway with a small lantern     Check in soon
//   off   an empty, unlit doorway                Isolation risk
//   none  a dashed doorway with a plus           Needs a companion
//
// The four pictures differ in shape, not only in color, and a status word is
// always printed beside them, so nobody has to read the picture to know the
// status. The mark is decoration (aria-hidden); styles.css colors it for each
// theme. Everything is drawn on the server, with no JavaScript.

import { html, raw } from './html.js';
import { t } from '../i18n/index.js';
import { firstName } from '../roles/viewer.js';

export const LIGHT_FOR_STATUS = Object.freeze({ ok: 'on', due_soon: 'low', at_risk: 'off', needs_match: 'none' });
export const lightFor = (status) => LIGHT_FOR_STATUS[status] || 'off';

// The same 48 x 48 drawing as public/brand/porchlight-mark.svg.
const ROOF = 'M8 22.5 24 9l16 13.5';
const DOOR = 'M15 41V28.5a9 9 0 0 1 18 0V41z';
const STEP = 'M10.5 41.75h27';

export function porchMark(light = 'on', { className = '', transitionName = '' } = {}) {
  const style = transitionName ? ` style="view-transition-name: ${transitionName}"` : '';
  return raw(
    `<svg class="porch-mark pm-${light}${className ? ` ${className}` : ''}" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" focusable="false"${style}>` +
      '<circle class="pm-halo" cx="24" cy="30" r="25"/>' +
      `<path class="pm-roof" d="${ROOF}"/>` +
      `<path class="pm-door" d="${DOOR}"/>` +
      '<circle class="pm-glow" cx="24" cy="29" r="6"/><circle class="pm-core" cx="24" cy="29" r="3.25"/>' +
      '<path class="pm-plus" d="M24 26v8m-4-4h8"/>' +
      `<path class="pm-step" d="${STEP}"/>` +
      '</svg>'
  );
}

// The glow around a lit doorway: one gradient, drawn once per page (layout.js
// puts it at the end of <body>) and used by every porch light on that page.
export const PORCH_DEFS = raw(
  '<svg class="porch-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>' +
    '<radialGradient id="porch-glow"><stop offset="0" stop-color="#ffd66b" stop-opacity="0.7"/><stop offset="0.45" stop-color="#f29f22" stop-opacity="0.28"/><stop offset="1" stop-color="#f29f22" stop-opacity="0"/></radialGradient>' +
    '</defs></svg>'
);

// A name that is safe to use as a view-transition-name (a CSS identifier), so
// a senior's mark can travel from a list to their own page. Ids we make are
// already safe ("s-harold", "s-1a2b3c4d"); anything else gets no name.
export const doorName = (id) => (/^[a-z][a-z0-9-]{0,40}$/i.test(String(id)) ? `door-${id}` : '');

// ----- the street: every senior's porch, most urgent first -----
// `assessments` come from dashboardSummary() (src/risk.js), already sorted.
// `justLit`: the id of a senior whose light just came back on (a call was
// logged a moment ago), so that one porch lights up as the page arrives.
// `linkBase`: the page whose cards the porches link to ('' = this page).
export function porchStreet({ assessments, justLit = null, headingId = 'street-heading', linkBase = '' }) {
  if (!assessments.length) return '';
  const lit = assessments.filter((a) => a.status === 'ok' || a.status === 'due_soon').length;
  return html`
    <section class="street" aria-labelledby="${headingId}">
      <div class="street-head">
        <h2 id="${headingId}">${t('core.street.count', { on: lit, n: assessments.length })}</h2>
        <p>${t('core.street.explain')}</p>
      </div>
      <ol class="street-row" role="list">
        ${assessments.map((a) => porchHouse(a, justLit === a.senior.id, linkBase))}
      </ol>
    </section>`;
}

function houseNote(a) {
  if (a.asked) return t('core.street.asked');
  if (a.status === 'needs_match') return t('core.street.waiting');
  if (a.status === 'at_risk' || a.status === 'due_soon') return t(`core.street.days.${a.daysSince === 1 ? 'one' : 'other'}`, { n: a.daysSince });
  return '';
}

function porchHouse(a, justLit, linkBase) {
  const light = lightFor(a.status);
  const note = houseNote(a);
  return html`
        <li class="street-house sh-${light}${a.trend.dropping ? ' sh-dropping' : ''}${a.asked ? ' sh-asked' : ''}${justLit ? ' sh-just-lit' : ''}">
          <a href="${linkBase}#senior-${a.senior.id}">
            ${porchMark(light)}
            <span class="street-name">${firstName(a.senior)}</span>
            <span class="street-status">${a.info.label}${a.trend.dropping ? html`<span class="visually-hidden">, ${t('core.components.contactDropping')}</span>` : ''}</span>
            ${note ? html`<span class="street-note">${note}</span>` : ''}
          </a>
        </li>`;
}

// ----- one large porch, for a single senior (their own page, a family member's page) -----
// The house at night with its door lit, dim, or dark. Decoration only: the
// sentence beside it says the same thing in words.
export function porchScene(light = 'on', { className = '' } = {}) {
  return raw(
    `<svg class="porch-scene ps-${light}${className ? ` ${className}` : ''}" viewBox="0 0 320 240" aria-hidden="true" focusable="false">` +
      '<rect class="ps-sky" width="320" height="240" rx="20"/>' +
      '<g class="ps-stars"><circle cx="38" cy="36" r="2.2"/><circle cx="92" cy="22" r="1.7"/><circle cx="206" cy="28" r="2.2"/><circle cx="292" cy="96" r="1.7"/><circle cx="22" cy="100" r="1.7"/><circle cx="150" cy="16" r="1.4"/><circle cx="252" cy="130" r="1.4"/></g>' +
      '<g class="ps-moon"><circle cx="262" cy="50" r="16"/><circle class="ps-moon-cut" cx="270" cy="44" r="14"/></g>' +
      '<path class="ps-ground" d="M0 198h320v22a20 20 0 0 1-20 20H20a20 20 0 0 1-20-20z"/>' +
      '<path class="ps-pool" d="M132 198h56l40 42H92z"/>' +
      '<path class="ps-wall" d="M78 198v-84l82-56 82 56v84z"/>' +
      '<circle class="ps-halo" cx="160" cy="152" r="78"/>' +
      '<path class="ps-roof" d="M62 118 160 50l98 68"/>' +
      '<path class="ps-door" d="M134 198v-50a26 26 0 0 1 52 0v50z"/>' +
      '<circle class="ps-glow" cx="160" cy="150" r="16"/><circle class="ps-core" cx="160" cy="150" r="8.5"/>' +
      '<path class="ps-plus" d="M160 140v24m-12-12h24"/>' +
      '<rect class="ps-step" x="120" y="194" width="80" height="9" rx="4.5"/>' +
      '</svg>'
  );
}
