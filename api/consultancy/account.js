// Consultancy account:
// - GET looks up the caller's own plan/expiry + 7-day trial eligibility
// - POST registers/claims a consultancy row after login/signup, OR activates a
//   one-time 7-day free trial (`action: 'start_trial'`) with multi-account
//   Google/email/device/phone/network abuse protection.
// Merged into one file to stay under Vercel Hobby's 12-serverless-function cap.
const crypto = require('crypto');
const { verifyAuthUser } = require('../_lib/authUser');
const { signSession } = require('../_lib/sessionToken');
const { TRIAL_DAYS } = require('../_lib/plans');
const {
  getConsultancyByEmail,
  insertConsultancyShell,
  claimConsultancyOwner,
  activateConsultancyTrial,
  hasPaidOrderForEmail,
  findTrialClaimConflicts,
  insertTrialClaim,
  friendlyDbError,
  isMissingTableError,
  hasServiceRoleKey,
} = require('../_lib/supabaseAdmin');

function isAdminConfigured() {
  return typeof hasServiceRoleKey === 'function'
    ? hasServiceRoleKey()
    : Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

// Without the service-role key this endpoint cannot read or write the
// consultancies table or sign session tokens. It used to pretend everything
// was fine (a fake "no plan" account with no token), which made consultancy
// login look randomly broken. Fail loudly with a clear message instead.
function sendNotConfigured(res) {
  console.error('consultancy/account: SUPABASE_SERVICE_ROLE_KEY is not set on this deployment. Add it in Vercel > Project > Settings > Environment Variables and redeploy.');
  res.status(503).json({
    ok: false,
    error: 'Consultancy accounts are temporarily unavailable because this site is missing a server setting. Please tell the site owner (ViaTestPrep) - it is a quick fix.',
  });
}

function canonicalizeEmail(email) {
  const raw = String(email || '').trim().toLowerCase();
  const at = raw.indexOf('@');
  if (at <= 0) return raw;
  let local = raw.slice(0, at);
  let domain = raw.slice(at + 1);
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') {
    const plusIdx = local.indexOf('+');
    if (plusIdx !== -1) local = local.slice(0, plusIdx);
    local = local.replace(/\./g, '');
  }
  return `${local}@${domain}`;
}

function normalizeConsultancyName(name) {
  const norm = String(name || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
  return norm.length >= 3 ? norm : '';
}

function normalizePhone10(phone) {
  const digits = String(phone || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('977') && digits.length >= 13) return digits.slice(3, 13);
  if (digits.startsWith('0') && digits.length === 11) return digits.slice(1);
  if (digits.length > 10) return digits.slice(-10);
  return digits;
}

function getClientIp(req) {
  const h = (req && req.headers) || {};
  const xff = h['x-forwarded-for'] || h['x-real-ip'] || '';
  if (xff) {
    const first = String(xff).split(',')[0].trim();
    if (first) return first;
  }
  return (req && req.socket && req.socket.remoteAddress) ? String(req.socket.remoteAddress) : '';
}

function hashSignal(ns, value) {
  const v = String(value || '').trim();
  if (!v) return null;
  const secret = process.env.SESSION_TOKEN_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'vtp-trial-signal-salt';
  return crypto.createHmac('sha256', secret).update(`${ns}:${v}`).digest('hex');
}

async function computeTrialStatus(row, user, deviceId, req) {
  if (!row) return { trialUsed: false, trialEligible: true, trialBlockedReason: null };
  if (row.trial_used || (row.plan_name && row.plan_name !== 'None')) {
    return {
      trialUsed: true,
      trialEligible: false,
      trialBlockedReason: row.plan_name === 'Trial'
        ? 'Your 7-day free trial has already been activated on this account.'
        : 'Free trial is only available before activating a paid plan.',
    };
  }
  try {
    if (await hasPaidOrderForEmail(user.email)) {
      return {
        trialUsed: true,
        trialEligible: false,
        trialBlockedReason: 'This account already has a paid subscription history.',
      };
    }
    const cleanDeviceId = typeof deviceId === 'string' ? deviceId.trim().slice(0, 128) : '';
    const conflict = await findTrialClaimConflicts({
      canonicalEmail: canonicalizeEmail(user.email),
      googleSub: user.googleSub || null,
      deviceHash: cleanDeviceId ? hashSignal('device', cleanDeviceId) : null,
      ipHash: hashSignal('ip', getClientIp(req)),
    });
    if (conflict) {
      return {
        trialUsed: false,
        trialEligible: false,
        trialBlockedReason: conflict.message,
      };
    }
  } catch (err) {
    // This lookup only decides whether to show the "start free trial" button.
    // It must never block login/password-reset sign-in: the real abuse check
    // runs again server-side inside the `start_trial` action, which refuses to
    // grant a trial if it cannot complete. So log and carry on.
    if (!(isMissingTableError(err) || String((err && err.message) || '').includes('42703'))) {
      console.error('consultancy/account: trial eligibility check failed (login continues):', err);
    }
    return { trialUsed: false, trialEligible: true, trialBlockedReason: null };
  }
  return { trialUsed: false, trialEligible: true, trialBlockedReason: null };
}

module.exports = async (req, res) => {
  if (req.method === 'GET') {
    try {
      const user = await verifyAuthUser(req.query.accessToken);
      if (!user) {
        res.status(401).json({ ok: false, error: 'Could not verify your login session. Please log in again.' });
        return;
      }

      if (!isAdminConfigured()) {
        sendNotConfigured(res);
        return;
      }

      const data = await getConsultancyByEmail(user.email);
      if (!data) {
        res.status(404).json({ ok: false, error: 'No consultancy found for that account' });
        return;
      }

      const trialStatus = await computeTrialStatus(data, user, req.query.deviceId, req);

      res.status(200).json({
        ok: true,
        id: data.id,
        name: data.name,
        planName: data.plan_name,
        expiresAt: data.expires_at,
        ...trialStatus,
        sessionToken: signSession('consultancy', data.id),
      });
    } catch (err) {
      console.error('consultancy/account GET error:', err);
      res.status(500).json({ ok: false, error: friendlyDbError(err) || 'Could not look up consultancy. Please try again in a moment.' });
    }
    return;
  }

  if (req.method === 'POST') {
    try {
      const { accessToken, name, action, phone, deviceId } = req.body || {};
      const user = await verifyAuthUser(accessToken);
      if (!user) {
        res.status(401).json({ ok: false, error: 'Could not verify your login session. Please log in again.' });
        return;
      }

      if (action === 'start_trial') {
        const cleanName = String(name || '').trim().slice(0, 120);
        const nameNorm = normalizeConsultancyName(cleanName);
        const phone10 = normalizePhone10(phone);

        if (cleanName.length < 2 || !nameNorm) {
          res.status(400).json({ ok: false, error: 'Please enter your consultancy name (at least 3 characters).' });
          return;
        }
        if (phone10.length < 8) {
          res.status(400).json({ ok: false, error: 'Please enter a valid business phone / WhatsApp number to start your free trial.' });
          return;
        }

        const trialStartedAt = new Date().toISOString();
        const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 86400000).toISOString();

        if (!isAdminConfigured()) {
          sendNotConfigured(res);
          return;
        }

        let row = await getConsultancyByEmail(user.email);
        if (row && !row.owner_user_id) {
          row = await claimConsultancyOwner(row.id, user.id);
        } else if (!row) {
          row = await insertConsultancyShell({
            name: cleanName,
            email: user.email,
            owner_user_id: user.id,
          });
        }

        if (row.trial_used || (row.plan_name && row.plan_name !== 'None')) {
          res.status(409).json({
            ok: false,
            error: 'Your 7-day free trial has already been used on this consultancy account. Please choose a paid plan to continue.',
          });
          return;
        }

        if (await hasPaidOrderForEmail(user.email)) {
          res.status(409).json({
            ok: false,
            error: 'This account already has a paid subscription history. Please choose a plan to renew.',
          });
          return;
        }

        const canonicalEmail = canonicalizeEmail(user.email);
        const cleanDeviceId = typeof deviceId === 'string' ? deviceId.trim().slice(0, 128) : '';
        const phoneHash = hashSignal('phone', phone10);
        const deviceHash = cleanDeviceId ? hashSignal('device', cleanDeviceId) : null;
        const ipHash = hashSignal('ip', getClientIp(req));

        const conflict = await findTrialClaimConflicts({
          canonicalEmail,
          googleSub: user.googleSub || null,
          phoneHash,
          deviceHash,
          ipHash,
          consultancyNameNorm: nameNorm,
        });

        if (conflict) {
          res.status(409).json({
            ok: false,
            error: conflict.message + ' Please choose a paid plan to continue.',
            trialBlockedReason: conflict.message,
          });
          return;
        }

        const updated = await activateConsultancyTrial(row.id, {
          name: cleanName,
          trial_phone: phone10,
          google_sub: user.googleSub || null,
          trial_started_at: trialStartedAt,
          trial_ends_at: trialEndsAt,
        });

        await insertTrialClaim({
          consultancy_id: updated.id,
          user_id: user.id,
          google_sub: user.googleSub || null,
          email: user.email.toLowerCase(),
          canonical_email: canonicalEmail,
          phone_hash: phoneHash,
          consultancy_name_norm: nameNorm,
          device_hash: deviceHash,
          ip_hash: ipHash,
        });

        res.status(200).json({
          ok: true,
          id: updated.id,
          name: updated.name,
          planName: updated.plan_name,
          expiresAt: updated.expires_at,
          trialUsed: true,
          trialEligible: false,
          trialBlockedReason: null,
          sessionToken: signSession('consultancy', updated.id),
        });
        return;
      }

      const cleanName = (name || '').trim() || user.email;
      let row;
      let trialStatus = { trialUsed: false, trialEligible: true, trialBlockedReason: null };
      if (!isAdminConfigured()) {
        sendNotConfigured(res);
        return;
      } else {
        row = await getConsultancyByEmail(user.email);
        if (row && !row.owner_user_id) {
          row = await claimConsultancyOwner(row.id, user.id);
        } else if (!row) {
          row = await insertConsultancyShell({
            name: cleanName,
            email: user.email,
            owner_user_id: user.id,
          });
        }
        trialStatus = await computeTrialStatus(row, user, deviceId, req);
      }

      const sessionToken = signSession('consultancy', row.id);
      if (!sessionToken) { sendNotConfigured(res); return; }
      res.status(200).json({
        ok: true,
        id: row.id,
        name: row.name,
        planName: row.plan_name,
        expiresAt: row.expires_at,
        ...trialStatus,
        sessionToken,
      });
    } catch (err) {
      console.error('consultancy/account POST error:', err);
      res.status(500).json({ ok: false, error: friendlyDbError(err) || 'Could not set up your consultancy account. Please try again in a moment.' });
    }
    return;
  }

  res.status(405).json({ ok: false, error: 'Method not allowed' });
};
