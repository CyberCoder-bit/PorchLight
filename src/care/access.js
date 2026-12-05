// Who may ask for a call or raise a concern. Same row shape as
// src/roles/access.js: { method, path, roles, own? }. An admin may do both for
// anyone (and is the only one who can mark a concern as followed up, so that
// route needs no row here).

const isSelf = ({ viewer, params }) => params.id === viewer.id;
const isMySenior = ({ viewer, params, store }) =>
  store.activeMatchesForVolunteer(viewer.id).some((m) => m.seniorId === params.id);

const isMyOwnCall = ({ viewer, params, store }) => store.contacts.some((c) => c.id === params.id && c.seniorId === viewer.id);

export const CARE_RULES = Object.freeze([
  { method: 'POST', path: '/seniors/:id/ask', roles: ['senior'], own: isSelf, note: 'a senior asks for a call' },
  { method: 'POST', path: '/seniors/:id/ask/withdraw', roles: ['senior'], own: isSelf },
  { method: 'POST', path: '/contacts/:id/confirm', roles: ['senior'], own: isMyOwnCall, note: 'the senior says whether a logged call happened' },
  { method: 'POST', path: '/seniors/:id/concern', roles: ['volunteer'], own: isMySenior, note: 'only the coordinator reads it' },
]);
