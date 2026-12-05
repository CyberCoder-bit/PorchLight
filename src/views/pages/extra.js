// The demo tour: Hal's story in four one-click stops, then the rest of the
// product. Register routes here; never edit src/app.js. See the ctx contract
// in app.js.
//
// Every stop can be opened by whoever is looking:
//   - `demo`: a one-click demo person (POST /sign-in/demo), landing on `href`;
//   - `coordinator`: a coordinator page. A signed-in coordinator gets a plain
//     link. Anyone else gets the sign-in page with the stop as its ?next=, or,
//     where DEMO_COORDINATOR_BUTTON is set, a one-click coordinator button;
//   - neither: a public page, linked directly.
// So no stop is ever a card without a button.

import { html } from '../html.js';
import { backLink, tx } from '../components.js';
import { demoButton } from '../../auth/views.js';
import { SEED_ADMIN_EMAIL } from '../../auth/routes.js';
import { seesEverything } from '../../roles/viewer.js';
import { t } from '../../i18n/index.js'; // [v2 i18n]

// [v2 i18n] title, notice and action are catalog keys (core.tour.<id>.*),
// read in the reader's language each time (outside a request: English).
const stop = (id, more) => ({
  id,
  get title() { return t(`core.tour.${id}.title`); },
  get notice() { return t(`core.tour.${id}.notice`); },
  get action() { return t(`core.tour.${id}.action`); },
  ...more,
});

export const TOUR_SECTIONS = [
  {
    id: 'story',
    stops: [
      stop('family', { demo: 'family', href: '/dashboard' }),
      stop('sparks', { demo: 'volunteer', href: '/seniors/s-harold#sparks' }),
      stop('week', { demo: 'volunteer', href: '/volunteers/v-ethan/week' }),
      stop('ask', { demo: 'senior', href: '/seniors/s-harold#ask' }),
    ],
  },
  {
    id: 'languages',
    stops: [
      stop('samira', { demo: 'senior-ar', href: '/messages/m-samira-jordan' }),
      stop('jordan', { demo: 'volunteer-translate', href: '/seniors/s-samira#sparks' }),
    ],
  },
  {
    id: 'coordinator',
    stops: [
      stop('street', { coordinator: true, href: '/admin/dashboard' }),
      stop('attention', { coordinator: true, href: '/admin/attention' }),
      stop('match', { coordinator: true, href: '/admin/match?seniorId=s-eugene' }),
      stop('reset', { coordinator: true, href: '/admin/demo/reset' }),
    ],
  },
  {
    id: 'everyone',
    stops: [stop('help', { href: '/help' })],
  },
];
export const TOUR_STEPS = TOUR_SECTIONS.flatMap((section) => section.stops);

function stopButton(step, { coordinator, coordinatorButton, primary }) {
  const cls = `button${primary ? '' : ' button-secondary'}`;
  if (step.demo) return demoButton({ as: step.demo, label: step.action, next: step.href, className: `${cls} person-button` });
  if (step.coordinator && !coordinator) {
    return coordinatorButton
      ? demoButton({ as: 'coordinator', label: step.action, next: step.href, className: `${cls} person-button` })
      : html`<a class="${cls} print-url" href="/sign-in?next=${encodeURIComponent(step.href)}">${step.action}</a>`;
  }
  return html`<a class="${cls} print-url" href="${step.href}">${step.action}</a>`;
}

export function tourPage({ textSize, coordinator = false, coordinatorButton = false }) {
  const xl = textSize === 'xlarge';
  let n = 0;
  return html`
    ${backLink('/', t('core.back.home'))}
    <h1>${tx('core.tour.title')}</h1>
    <p class="lead">${tx('core.tour.lead')}</p>
    ${TOUR_SECTIONS.map(
      (section) => html`
    <section class="tour-section" aria-labelledby="tour-${section.id}">
      <h2 id="tour-${section.id}">${t(`core.tour.section.${section.id}`)}</h2>
      ${section.id === 'coordinator' && !coordinator && !coordinatorButton
        ? html`<p class="muted">${tx('core.tour.coordinatorNote', { email: SEED_ADMIN_EMAIL })}</p>`
        : ''}
      <ol class="tour-steps" role="list" start="${n + 1}">
        ${section.stops.map((step) => {
          n += 1;
          return html`
        <li class="card tour-step" id="stop-${step.id}">
          <span class="step-number" aria-hidden="true">${n}</span>
          <h3>${tx('core.tour.step', { n, title: step.title })}</h3>
          <p><strong>${tx('core.tour.notice')}</strong> ${step.notice}</p>
          <div class="button-row">
            ${stopButton(step, { coordinator, coordinatorButton, primary: n === 1 })}
            ${step.id === 'help'
              ? html`<form method="post" action="/prefs/text-size" class="inline-form">
                  <input type="hidden" name="back" value="/tour">
                  <button type="submit" class="button button-secondary" name="size" value="${xl ? 'normal' : 'xlarge'}">${t(xl ? 'core.tour.textNormal' : 'core.tour.textLarge')}</button>
                </form>`
              : ''}
          </div>
        </li>`;
        })}
      </ol>
    </section>`
    )}
    <p>${tx('core.tour.done')} <a href="/roadmap">${tx('core.tour.next')}</a> · <a href="/">${tx('core.tour.backHome')}</a></p>`;
}

export function registerDesignPages(router, ctx) {
  router.get('/tour', (req, res) => {
    ctx.render(req, res, {
      title: t('core.title.tour'),
      active: 'tour',
      body: tourPage({
        textSize: req.cookies.textsize,
        coordinator: seesEverything(req.viewer),
        coordinatorButton: Boolean(ctx.demo?.coordinatorButton),
      }),
    });
  });
}
