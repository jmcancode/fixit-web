// Admin console + app admin mode. Mounted behind requireAuthStrict + requireAdmin.
import adminService from '../services/admin.service.js';
import auditService from '../services/audit.service.js';
import contentService from '../services/content.service.js';
import { CONTENT_DEFAULTS } from '../content/defaults.js';
import { COPY_SCHEMA, RICH_TEXT_HELP, TOKENS } from '../content/copy.js';
import xtmService from '../services/xtm.service.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { REQUEST_STATUS } from '../utils/constants.js';

const ID = /^[A-Za-z0-9_-]{1,128}$/;
const checkId = (id) => {
  if (!ID.test(id)) throw ApiError.badRequest('Invalid id');
  return id;
};

// GET /v1/admin/summary
export const summary = asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ summary: await adminService.summary() });
});

// GET /v1/admin/requests?status=requested
export const listRequests = asyncHandler(async (req, res) => {
  const status = req.query.status || 'requested';
  if (!REQUEST_STATUS.includes(status)) throw ApiError.badRequest('Unknown status');
  res.json({ requests: await adminService.listRequests(status) });
});

// GET /v1/admin/requests/:id
export const getRequest = asyncHandler(async (req, res) => {
  res.json({ request: await adminService.getRequest(checkId(req.params.id)) });
});

// PATCH /v1/admin/requests/:id  { action: 'schedule', techId, date, windowId, crewNote } | { action: 'cancel', reason }
export const updateRequest = asyncHandler(async (req, res) => {
  const id = checkId(req.params.id);
  const { action, techId, date, windowId, crewNote, reason } = req.body;
  if (action === 'schedule') {
    if (!techId || !date || !windowId) throw ApiError.badRequest('Pick a crew member, a day and a window');
    return res.json({ request: await adminService.schedule(id, { techId: checkId(techId), date, windowId, crewNote }, req.admin.uid) });
  }
  return res.json({ request: await adminService.cancel(id, { reason }, req.admin.uid) });
});

// GET /v1/admin/crew
export const crew = asyncHandler(async (_req, res) => {
  res.json({ crew: await adminService.crew() });
});

// GET /v1/admin/members
export const members = asyncHandler(async (_req, res) => {
  res.json({ members: await adminService.members() });
});

// GET /v1/admin/team
export const team = asyncHandler(async (_req, res) => {
  res.json({ team: await adminService.team() });
});

// GET /v1/admin/users/lookup?email=
export const lookupUser = asyncHandler(async (req, res) => {
  const email = String(req.query.email || '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw ApiError.badRequest('Enter an email address');
  res.json({ user: await adminService.lookupUser(email) });
});

// PATCH /v1/admin/users/:uid/roles  { isTechnician?, isAdmin? }
export const setRoles = asyncHandler(async (req, res) => {
  res.json({ user: await adminService.setRoles(checkId(req.params.uid), req.body, req.admin.uid) });
});

// GET /v1/admin/content  — everything, for the editor
export const getContent = asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  contentService.clearCache();
  const [content, meta] = await Promise.all([contentService.all(), contentService.meta()]);
  // The starting copy and the map of every editable field, so the console can
  // build the Site copy and Legal pages editors and offer "use starting copy".
  res.json({
    content,
    meta,
    defaults: CONTENT_DEFAULTS,
    copy: { schema: COPY_SCHEMA, tokens: TOKENS, richTextHelp: RICH_TEXT_HELP },
  });
});

// PUT /v1/admin/content/:key
export const publishContent = asyncHandler(async (req, res) => {
  res.json({ content: await contentService.publish(req.params.key, req.body, req.admin.uid) });
});

// GET /v1/admin/content/:key/history
export const contentHistory = asyncHandler(async (req, res) => {
  res.json({ history: await contentService.history(req.params.key) });
});

// GET /v1/admin/audit
export const audit = asyncHandler(async (_req, res) => {
  res.json({ audit: await adminService.audit(100) });
});

// GET /v1/admin/xtm/quotes?status=
export const xtmQuotes = asyncHandler(async (req, res) => {
  res.json({ quotes: await xtmService.quotes({ status: req.query.status || undefined }) });
});

// PATCH /v1/admin/xtm/quotes/:id  { status }
export const xtmQuoteStatus = asyncHandler(async (req, res) => {
  const { quote, before } = await xtmService.setQuoteStatus(checkId(req.params.id), req.body.status);
  await auditService.log(req.admin.uid, 'xtm.quote.status', `quoteRequests/${quote.id}`, { before, after: quote.status });
  res.json({ quote });
});

// GET /v1/admin/xtm/messages
export const xtmMessages = asyncHandler(async (_req, res) => {
  res.json({ messages: await xtmService.messages() });
});

// GET /v1/admin/xtm/messages/:id — the message and its replies
export const xtmThread = asyncHandler(async (req, res) => {
  res.json({ thread: await xtmService.thread(checkId(req.params.id)) });
});

// POST /v1/admin/xtm/messages/:id/replies  { body }
export const xtmReply = asyncHandler(async (req, res) => {
  const id = checkId(req.params.id);
  const me = await adminService.lookupUser(req.user.email || '').catch(() => null);
  const thread = await xtmService.reply(id, { body: req.body?.body, authorId: req.admin.uid, authorName: me?.name || null });
  await auditService.log(req.admin.uid, 'xtm.message.reply', `contacts/${id}`);
  res.status(201).json({ thread });
});

export default {
  summary, listRequests, getRequest, updateRequest, crew, members, team, lookupUser, setRoles,
  getContent, publishContent, contentHistory, audit, xtmQuotes, xtmQuoteStatus, xtmMessages, xtmThread, xtmReply,
};
