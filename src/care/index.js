// "Ask for a call" and "Tell the coordinator" (see ./requests.js).
// Register routes here; never edit src/app.js. See the ctx contract in app.js.
// Who may use each route is in ./access.js, checked on the server before the
// handler runs (src/roles/).

import { askForCall, withdrawRequest, raiseConcern, resolveConcern, raiseNotConfirmed, MAX_CONCERN_CHARS } from './requests.js';
import { t } from '../i18n/index.js';

export function registerCare(router, ctx) {
  const { store, now } = ctx;

  // Short messages shown after each action (?msg=...), in the reader's language.
  for (const [name, key] of Object.entries({
    asked: 'core.flash.asked',
    ask_withdrawn: 'core.flash.askWithdrawn',
    concern_sent: 'core.flash.concernSent',
    concern_resolved: 'core.flash.concernResolved',
    confirmed: 'core.flash.confirmed',
  })) {
    Object.defineProperty(ctx.flashMessages, name, { get: () => t(key), enumerable: true, configurable: true });
  }

  router.post('/seniors/:id/ask', (req, res) => {
    const senior = ctx.seniorOr404(req.params.id);
    askForCall(store, senior.id, now());
    store.save();
    res.redirect(`/seniors/${encodeURIComponent(senior.id)}?msg=asked`);
  });

  router.post('/seniors/:id/ask/withdraw', (req, res) => {
    const senior = ctx.seniorOr404(req.params.id);
    withdrawRequest(store, senior.id, now());
    store.save();
    res.redirect(`/seniors/${encodeURIComponent(senior.id)}?msg=ask_withdrawn`);
  });

  // A volunteer's concern. The note is required: a blank concern gives the
  // coordinator nothing to act on. A problem comes back as the senior's page
  // with the message beside the box (?concern=empty or ?concern=long).
  router.post('/seniors/:id/concern', (req, res) => {
    const senior = ctx.seniorOr404(req.params.id);
    const note = ctx.str(req.body.note);
    const page = `/seniors/${encodeURIComponent(senior.id)}`;
    if (ctx.isInvisible(note)) return res.redirect(`${page}?concern=empty#concern`);
    if (ctx.chars(note) > MAX_CONCERN_CHARS) return res.redirect(`${page}?concern=long#concern`);
    raiseConcern(store, { seniorId: senior.id, volunteerId: req.viewer?.kind === 'volunteer' ? req.viewer.id : null, note }, now());
    store.save();
    res.redirect(`${page}?msg=concern_sent`);
  });

  // "Did Ethan visit on Saturday?" The senior's own answer: yes, no, or not
  // sure. A "no" goes quietly to the coordinator; the flags never depend on it,
  // so a senior who never signs in is not held against anyone.
  router.post('/contacts/:id/confirm', (req, res) => {
    const contact = store.contacts.find((c) => c.id === req.params.id);
    if (!contact || contact.status !== 'completed') throw ctx.httpError(404, t('core.http.noCall'));
    const answer = ctx.str(req.body.answer);
    if (!['yes', 'no', 'unsure'].includes(answer)) throw ctx.httpError(400, t('core.http.noCall'));
    if (!contact.confirmed) {
      contact.confirmed = answer;
      contact.confirmedAt = now().toISOString();
      if (answer === 'no') raiseNotConfirmed(store, contact, now());
      store.save();
    }
    res.redirect(`/seniors/${encodeURIComponent(contact.seniorId)}?msg=confirmed`);
  });

  router.post('/admin/concerns/:id/resolve', (req, res) => {
    const concern = resolveConcern(store, req.params.id, now());
    if (!concern) throw ctx.httpError(404, t('core.http.noConcern'));
    store.save();
    res.redirect(`/admin/attention?msg=concern_resolved#senior-${encodeURIComponent(concern.seniorId)}`);
  });
}
