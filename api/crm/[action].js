// Single Vercel serverless function serving all Phase 3 /api/crm/* endpoints
// (keeps total serverless functions at 12 / 12 on Vercel Hobby).
const { inquiryInfo, inquirySubmit } = require('../_crm/inquiry');
const { notesHandler, installmentsHandler } = require('../_crm/notes-installments');
const { batchesHandler, attendanceHandler } = require('../_crm/batches-attendance');
const { parentLinkHandler, parentReportViewHandler } = require('../_crm/parent-reports');
const { staffHandler, staffLoginHandler, csvImportHandler, rosterHandler } = require('../_crm/staff-and-csv');

const handlers = {
  'inquiry-info': inquiryInfo,
  'inquiry': inquirySubmit,
  'notes': notesHandler,
  'installments': installmentsHandler,
  'batches': batchesHandler,
  'attendance': attendanceHandler,
  'parent-link': parentLinkHandler,
  'parent-report': parentReportViewHandler,
  'staff': staffHandler,
  'staff-login': staffLoginHandler,
  'csv-import': csvImportHandler,
  'roster': rosterHandler,
};

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Owner-Key, X-Session-Token');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const action = String((req.query && req.query.action) || '');
  const handler = Object.prototype.hasOwnProperty.call(handlers, action) ? handlers[action] : null;
  if (!handler) {
    return res.status(404).json({ ok: false, error: 'Unknown CRM endpoint' });
  }
  return handler(req, res);
};

module.exports.handlers = handlers;
