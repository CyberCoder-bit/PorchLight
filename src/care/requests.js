// "Ask for a call" and "Tell the coordinator": the two ways a person, not a
// rule, puts a senior on the Needs attention list.
//
//   - A senior presses "Ask for a call" on their own page. Their companion and
//     the coordinator see it until a call or visit is logged (or the senior
//     takes it back). One open request per senior.
//   - A volunteer writes a short note about something that worried them. Only
//     the coordinator sees it, until they mark it as followed up.
//
// Nothing here uses AI, and none of it is ever sent to the AI.

export const MAX_CONCERN_CHARS = 300;

export function askForCall(store, seniorId, now) {
  const open = store.openRequestForSenior(seniorId);
  if (open) return open;
  const request = { id: store.newId('r'), seniorId, createdAt: now.toISOString(), status: 'open', closedAt: null };
  store.requests.push(request);
  return request;
}

function closeRequest(store, seniorId, now, status) {
  const open = store.openRequestForSenior(seniorId);
  if (!open) return null;
  open.status = status;
  open.closedAt = now.toISOString();
  return open;
}

// A call or visit happened: the request is answered.
export const answerRequest = (store, seniorId, now) => closeRequest(store, seniorId, now, 'answered');
// The senior took it back.
export const withdrawRequest = (store, seniorId, now) => closeRequest(store, seniorId, now, 'withdrawn');

export function raiseConcern(store, { seniorId, volunteerId, note }, now) {
  const concern = { id: store.newId('k'), seniorId, volunteerId: volunteerId || null, note, createdAt: now.toISOString(), status: 'open', resolvedAt: null };
  store.concerns.push(concern);
  return concern;
}

// The senior said a logged call or visit did not happen. That becomes a concern
// for the coordinator (never a verdict, and never shown to the family): the
// note is written when it is shown, in the coordinator's language.
export function raiseNotConfirmed(store, contact, now) {
  const concern = { id: store.newId('k'), seniorId: contact.seniorId, volunteerId: contact.volunteerId || null, kind: 'not_confirmed', contactId: contact.id, note: '', createdAt: now.toISOString(), status: 'open', resolvedAt: null };
  store.concerns.push(concern);
  return concern;
}

// How long after a call the senior is asked about it.
export const CONFIRM_DAYS = 7;

export function resolveConcern(store, id, now) {
  const concern = store.concerns.find((c) => c.id === id);
  if (!concern) return null;
  if (concern.status === 'open') {
    concern.status = 'resolved';
    concern.resolvedAt = now.toISOString();
  }
  return concern;
}
