import { Webhook } from 'standardwebhooks';
import { authDestinationQuery } from './draftopus-auth-ui.mjs';

const endpoint = '/auth/email-hook';
const providerEndpoint = 'https://api.resend.com/emails';
const maxBodyBytes = 64 * 1024;
const allowedDestinations = ['', 'demo', 'account', 'membership', 'website'];

function hookResponse(status, message, extraHeaders) {
  const body = message ? { error: { http_code: status, message } } : {};
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extraHeaders },
  });
}

async function readBody(request, signal) {
  const contentLength = request.headers.get('Content-Length');
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > maxBodyBytes) return null;
  if (!request.body || signal.aborted) return '';
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  const stop = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener('abort', stop, { once: true });
  let size = 0;
  let body = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return signal.aborted ? '' : body + decoder.decode();
      size += value.byteLength;
      if (size > maxBodyBytes) {
        stop();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } finally {
    signal.removeEventListener('abort', stop);
    reader.releaseLock();
  }
}

function enrollmentEmail(event, config) {
  const recipient = event?.user?.email;
  const data = event?.email_data;
  if (typeof recipient !== 'string' || recipient.length > 254 || !/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(recipient) ||
      !data) return null;

  const callback = config.origin + '/auth/callback';
  if (data.email_action_type === 'magiclink' && data.redirect_to === callback + '?next=account' && /^\d{6,10}$/.test(data.token ?? '')) {
    return {
      to:[recipient],subject:'Confirm Draftopus account deletion',
      text:`Your one-time Draftopus account deletion code is ${data.token}. It expires in five minutes. Enter it only in the account deletion confirmation you opened. If you did not request deletion, ignore this email.`,
    };
  }
  if (data.email_action_type === 'recovery' && data.redirect_to === callback && /^\d{6,10}$/.test(data.token ?? '')) {
    return {
      to: [recipient], subject: 'Reset your Draftopus password',
      text: `Your one-time Draftopus recovery code is ${data.token}.\n\nEnter it at ${config.origin}/auth/reset-password to choose a new password. If you did not request this code, you can ignore this email.`,
    };
  }
  if (data.email_action_type !== 'signup' || typeof data.token_hash !== 'string' || !/^(?:pkce_)?[0-9a-f]{56}$/.test(data.token_hash)) return null;
  if (!allowedDestinations.some(next => data.redirect_to === callback + authDestinationQuery(next))) return null;

  const link = new URL('/auth/v1/verify', config.providerOrigin);
  link.searchParams.set('token', data.token_hash);
  link.searchParams.set('type', 'signup');
  link.searchParams.set('redirect_to', data.redirect_to);
  return {
    to: [recipient],
    subject: 'Confirm your Draftopus email address',
    text: [
      'Confirm your email address to finish creating your Draftopus account.',
      '',
      'Open this link in the browser where you signed up:',
      link.href,
      '',
      'If you did not create a Draftopus account, you can ignore this email.',
      '',
      'Draftopus',
    ].join('\n'),
  };
}

export async function deletionCodeDigest(env, challenge, token) {
  const key = await crypto.subtle.importKey('raw',new TextEncoder().encode(env.DRAFTOPUS_ACCOUNT_DELETE_KEY),
    {name:'HMAC',hash:'SHA-256'},false,['sign']);
  return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(challenge+'\n'+token))),
    byte=>byte.toString(16).padStart(2,'0')).join('');
}

export async function sendDraftopusAuthEmail(request, env, config) {
  const url = new URL(request.url);
  if (!config || url.protocol !== 'https:' || url.origin !== config.origin || url.pathname !== endpoint || url.search) {
    return hookResponse(404, 'Not found.');
  }
  if (request.method !== 'POST') return hookResponse(405, 'Method not allowed.', { Allow: 'POST' });
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return hookResponse(415, 'Expected a JSON request.');
  }
  const id = request.headers.get('webhook-id');
  const timestamp = request.headers.get('webhook-timestamp');
  const signature = request.headers.get('webhook-signature');
  if (!id || !/^[A-Za-z0-9_-]{1,128}$/.test(id) || !/^\d{10,11}$/.test(timestamp ?? '') || !signature || signature.length > 1024) {
    return hookResponse(401, 'Invalid webhook signature.');
  }

  const secret = env?.DRAFTOPUS_AUTH_MAIL_HOOK_SECRET;
  const apiKey = env?.RESEND_API_KEY;
  const sender = env?.KATCHAMAK_MAIL_FROM;
  const unavailable = () => hookResponse(503, 'Verification email is temporarily unavailable.', { 'Retry-After': '2' });
  const hasSigningSecret = typeof secret === 'string' && /^(?:v1,)?whsec_[A-Za-z0-9+/]{32,128}={0,2}$/.test(secret);
  const hasProviderKey = typeof apiKey === 'string' && Boolean(apiKey);
  const hasSender = typeof sender === 'string' && Boolean(sender);
  const hasProviderOrigin = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(config.providerOrigin);
  if (!hasSigningSecret || !hasProviderKey || !hasSender || !hasProviderOrigin) {
    console.warn('Draftopus verification email configuration is incomplete.', { hasSigningSecret, hasProviderKey, hasSender, hasProviderOrigin });
    return unavailable();
  }

  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(3800)]);
  let event;
  try {
    const body = await readBody(request, signal);
    if (signal.aborted) return unavailable();
    if (body === null) return hookResponse(413, 'Webhook payload is too large.');
    event = new Webhook(secret.replace(/^v1,/, '')).verify(body, {
      'webhook-id': id,
      'webhook-timestamp': timestamp,
      'webhook-signature': signature,
    });
  } catch {
    return hookResponse(401, 'Invalid webhook signature.');
  }

  const email = enrollmentEmail(event, config);
  if (!email) return hookResponse(400, 'Unsupported email request.');
  try {
    if (event.email_data.email_action_type === 'magiclink') {
      if (env.DRAFTOPUS_ACCOUNT_DELETION_ENABLED!=='1' || !/^dad_[a-f0-9]{64}$/.test(env.DRAFTOPUS_ACCOUNT_DELETE_KEY || ''))
        return hookResponse(400,'Unsupported email request.');
      const challenge=await env.DB.prepare(`SELECT c.account_id,c.challenge FROM account_deletion_challenges c
        JOIN draftopus_identity_accounts i ON i.account_id=c.account_id JOIN accounts a ON a.id=c.account_id
        WHERE i.issuer=? AND i.subject=? AND a.email=? AND a.status='active' AND c.expires>?`)
        .bind(config.providerOrigin,event.user.id,event.user.email.toLowerCase(),Date.now()).first();
      if (!challenge) return hookResponse(400,'No active verification request.');
      const digest=await deletionCodeDigest(env,challenge.challenge,event.email_data.token);
      const update=await env.DB.prepare(`UPDATE account_deletion_challenges SET code_digest=? WHERE account_id=? AND challenge=?
        AND (code_digest IS NULL OR code_digest=?)`).bind(digest,challenge.account_id,challenge.challenge,digest).run();
      if(!update.meta.changes) throw new Error('Verification request changed.');
    }
    const response = await fetch(providerEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + apiKey,
        'Content-Type': 'application/json',
        'Idempotency-Key': 'draftopus-auth-' + event.email_data.email_action_type + '/' + id,
      },
      body: JSON.stringify({ from: sender, ...email }),
      redirect: 'manual',
      signal,
    });
    if (response.ok) {
      if (response.body) void response.body.cancel().catch(() => {});
      return hookResponse(200);
    }
    const failure = await response.json().catch(() => null);
    const providerReason = ['validation_error', 'invalid_api_key', 'restricted_api_key', 'missing_api_key',
      'monthly_quota_exceeded', 'daily_quota_exceeded', 'rate_limit_exceeded'].includes(failure?.name)
      ? failure.name : 'unclassified';
    console.warn('Draftopus verification email rejected by Resend.', response.status, providerReason);
    return unavailable();
  } catch {
    console.warn('Draftopus verification email request to Resend failed.');
    return unavailable();
  }
}
