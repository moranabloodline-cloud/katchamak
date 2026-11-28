const styles = `
  :root{color-scheme:light dark;--page:#f5f2eb;--panel:#fffdfa;--ink:#27231d;--muted:#625a50;
    --line:#ded7cb;--field:#fff;--accent:#895717;--button:#f2b746;--button-ink:#241708;--error:#992e2e;
    --shadow:0 18px 54px #33260f12;font:1rem/1.5 'Segoe UI',system-ui,sans-serif}
  @media(prefers-color-scheme:dark){:root{--page:#101010;--panel:#191817;--ink:#f3efe7;--muted:#bdb3a5;
    --line:#39342e;--field:#151413;--accent:#edba70;--button:#eab662;--button-ink:#231608;--error:#ffaca5;
    --shadow:0 18px 54px #0005}}
  *{box-sizing:border-box} body{margin:0;min-height:100svh;display:grid;place-items:center;padding:32px 16px;
    background:var(--page);color:var(--ink)}
  main{width:min(100%,27rem)}
  .brand{display:flex;align-items:center;justify-content:center;gap:10px;margin:0 0 22px;color:var(--ink);
    font:700 1.65rem/1.2 Georgia,serif;text-decoration:none}
  .brand img{width:32px;height:32px;object-fit:contain}
  section{background:var(--panel);border:1px solid var(--line);border-radius:16px;
    padding:clamp(18px,5vw,28px);box-shadow:var(--shadow)}
  h1{font:700 clamp(1.55rem,5vw,1.95rem)/1.15 Georgia,serif;margin:0 0 9px;overflow-wrap:anywhere}
  p{margin:0;overflow-wrap:anywhere}.muted{color:var(--muted)}
  form{margin:0}.fields{display:grid;gap:14px;margin-top:19px}
  textarea{width:100%;min-height:8rem;resize:vertical;border:1px solid var(--line);border-radius:8px;padding:10px;background:var(--field);color:var(--ink);font:inherit}
  label{display:grid;gap:5px;font-weight:600;font-size:.9rem}
  label span{font-weight:400;color:var(--muted)}
  input:not([type=hidden]){width:100%;min-height:44px;border:1px solid var(--line);border-radius:8px;
    padding:8px 10px;color:var(--ink);background:var(--field);font:inherit}
  .actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
  .action{display:inline-flex;justify-content:center;align-items:center;gap:8px;min-height:44px;padding:8px 13px;
    border:1px solid var(--line);border-radius:8px;background:var(--field);color:var(--ink);
    font:600 .9rem 'Segoe UI',system-ui,sans-serif;text-align:center;text-decoration:none;cursor:pointer}
  .action.primary{background:var(--button);color:var(--button-ink);border-color:var(--button)}
  .action.full{width:100%}.action:hover{filter:brightness(.96)}
  a{color:var(--accent);text-underline-offset:3px}:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
  .message{border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin-top:14px;color:var(--error);font-size:.9rem}
  .alternative{display:flex;align-items:center;gap:10px;margin:15px 0;color:var(--muted);font-size:.85rem}
  .alternative::before,.alternative::after{content:'';flex:1;border-top:1px solid var(--line)}
  footer{border-top:1px solid var(--line);margin-top:20px;padding-top:13px;color:var(--muted);font-size:.9rem}
  footer p + p{margin-top:7px}
  .membership{display:grid;gap:3px;margin:18px 0 0;padding:12px;border:1px solid var(--line);border-radius:8px}
  .membership dt{color:var(--muted);font-size:.85rem}.membership dd{margin:0;font-weight:650}
`;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function renderPage(title, content, status = 200, providerOrigin) {
  const oauthOrigins = typeof providerOrigin === 'string' && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(providerOrigin)
    ? ` ${providerOrigin} https://accounts.google.com` : '';
  return new Response(`<!doctype html>
  <html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="robots" content="noindex,nofollow"><title>${title} · Draftopus</title><style>${styles}</style>
  </head><body><main>
    <a class="brand" href="https://draftopus.com"><img src="/draftopus-logo.png" alt="" width="32" height="32">Draftopus</a>
    <section aria-labelledby="auth-title"><h1 id="auth-title">${title}</h1>${content}</section>
    <footer><a href="https://draftopus.com/terms.html">Terms</a> · <a href="https://draftopus.com/privacy.html">Privacy</a> · <a href="https://draftopus.com/refunds.html">Refunds</a> · <a href="/support">Contact</a></footer>
  </main></body></html>`, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': `default-src 'none'; base-uri 'none'; form-action 'self'${oauthOrigins}; frame-ancestors 'none'; img-src 'self'; style-src 'unsafe-inline'`,
    },
  });
}

export const readAuthDestination = value => ['demo', 'account', 'membership'].includes(value) ? value : '';
export const authDestinationQuery = value => readAuthDestination(value) ? '?next=' + value : '';

// Keeping the receiving mailbox server-side lets customers contact the operator without signing in.
export async function draftopusSupport(request, env) {
  const page = (message='',status=200) => renderPage('Contact Draftopus', `<p class="muted">For account, project or privacy requests, send the team a message. For a payment or refund, contact <a href="https://paddle.net">Paddle buyer support</a>.</p>
    ${message ? '<p class="message" role="status">'+escapeHtml(message)+'</p>' : ''}
    <form class="fields" method="post" action="/support">
      <label>Your email<input required type="email" maxlength="254" name="email" autocomplete="email"></label>
      <label>Message<textarea required minlength="10" maxlength="3000" name="message"></textarea></label>
      <button class="action primary" type="submit">Send message</button></form>`,status);
  if(request.method==='GET')return page();
  if(request.method!=='POST')return new Response(null,{status:405,headers:{Allow:'GET, POST'}});
  if(request.headers.get('Origin')!==new URL(request.url).origin || request.headers.get('Content-Type')?.split(';')[0]!=='application/x-www-form-urlencoded')
    return page('Open the contact form to send a message.',403);
  if(!env.DB || !env.RESEND_API_KEY || !env.KATCHAMAK_MAIL_FROM || !env.KATCHAMAK_ADMIN_EMAIL)
    return page('The contact form is temporarily unavailable. Please try again later.',503);
  const reader=request.body?.getReader();
  if(!reader)return page('Enter an email address and a message.',400);
  const decoder=new TextDecoder();let body='',bytes=0;
  for(;;){
    const {done,value}=await reader.read();if(done)break;
    bytes+=value.length;if(bytes>40000){await reader.cancel();return page('Please shorten your message.',413);}
    body+=decoder.decode(value,{stream:true});
  }
  const fields=new URLSearchParams(body+decoder.decode()),email=fields.get('email')?.trim(),message=fields.get('message')?.trim();
  if(!email || email.length>254 || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email) || !message || message.length<10 || message.length>3000)
    return page('Enter a valid email address and a message between 10 and 3,000 characters.',400);
  const hour=Math.floor(Date.now()/3600000);
  try {
    // A global ceiling bounds mail expense. This table stores counters only.
    const permit=await env.DB.prepare(`INSERT INTO support_mail_budget(id,hour,requests) VALUES(1,?,1)
      ON CONFLICT(id) DO UPDATE SET hour=excluded.hour,requests=CASE WHEN hour=excluded.hour THEN requests+1 ELSE 1 END
      WHERE hour<>excluded.hour OR requests<10`).bind(hour).run();
    if(!permit.meta.changes)return page('The contact form is busy. Please try again in an hour.',429);
    const response=await fetch('https://api.resend.com/emails',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(5000),
      headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({from:env.KATCHAMAK_MAIL_FROM,to:[env.KATCHAMAK_ADMIN_EMAIL],reply_to:email,subject:'Draftopus support request',text:message})});
    if(!response.ok)throw new Error('unavailable');
    return renderPage('Message sent','<p>Thanks for contacting Draftopus. The team can reply to the email address you provided.</p><div class="actions"><a class="action" href="https://draftopus.com/">Return to Draftopus</a></div>');
  } catch {return page('We could not confirm delivery. Please try again later.',503);}
}

export function draftopusAuthPage({ mode, next, googleEnabled, providerOrigin, error, status = 200 }) {
  const destination = readAuthDestination(next);
  const query = authDestinationQuery(destination);
  if (mode === 'forgot-password' || mode === 'reset-password') {
    const resetting = mode === 'reset-password';
    return renderPage(resetting ? 'Enter your recovery code' : 'Reset your password', `<p class="muted">${resetting
      ? 'If your address has a Draftopus account, check your email for a one-time code.'
      : 'Enter the email address you use for Draftopus. We’ll send you a recovery code.'}</p>
      ${error ? `<p class="message" role="alert">${escapeHtml(error)}</p>` : ''}
      <form class="fields" method="post" action="/auth/${mode}">
        <label>Email address<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
        ${resetting ? '<label>Recovery code<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" maxlength="10" required></label><label>New password<input name="password" type="password" minlength="8" maxlength="128" autocomplete="new-password" required></label>' : ''}
        <button class="action primary full" type="submit">${resetting ? 'Save new password' : 'Send recovery code'}</button></form>
      <footer>${resetting ? '<p><a href="/auth/forgot-password">Request a new code</a></p>' : ''}<a href="/auth/sign-in">Back to sign in</a></footer>`, status);
  }
  if (mode === 'password-updated') return renderPage('Password updated', '<p>Sign in with your new password to reopen your account.</p><div class="actions"><a class="action primary" href="/auth/sign-in">Sign in</a></div>', status);
  if (mode === 'check-email') {
    return renderPage('Check your email', `<p class="muted">If registration can proceed, you’ll receive a confirmation link. Open it in this browser to finish creating your account.</p>
      <div class="actions"><a class="action primary" href="/auth/sign-in${query}">Back to sign in</a></div>`, status);
  }
  if (mode === 'logout') {
    return renderPage('Sign out of Draftopus', `<p class="muted">End your current Draftopus session on this device.</p>
      <form method="post" action="/auth/logout"><div class="actions"><button class="action primary" type="submit">Sign out</button>
      <a class="action" href="/account">Cancel</a></div></form>`, status);
  }
  const newAccount = mode === 'sign-up';
  const submitQuery = authDestinationQuery(destination || (newAccount ? 'demo' : ''));
  const label = newAccount ? 'Create account' : 'Sign in';
  const route = newAccount ? 'sign-up' : 'sign-in';
  const title = newAccount ? 'Create your Draftopus account' : 'Sign in to Draftopus';
  const intro = newAccount ? 'Create an account for free. A lifetime license unlocks project editing.'
    : 'Open your account, writing workspace, and license.';
  return renderPage(title, `<p class="muted">${intro}</p>
    ${error ? `<p class="message" role="alert">${escapeHtml(error)}</p>` : ''}
    <form class="fields" method="post" action="/auth/${route}${submitQuery}">
      <label>Email address<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
      <label>Password${newAccount ? '<span>Use at least 8 characters.</span>' : ''}
        <input type="password" name="password" autocomplete="${newAccount ? 'new-password' : 'current-password'}" ${newAccount ? 'minlength="8"' : ''} maxlength="128" required></label>
      <button class="action primary full" type="submit">${label}</button>
    </form>
    ${googleEnabled ? `<div class="alternative">or</div>
      <form method="post" action="/auth/google${submitQuery}"><button class="action full" type="submit">Continue with Google</button></form>` : ''}
    <footer>
      ${newAccount ? '' : '<p><a href="/auth/forgot-password">Forgot password?</a></p>'}
      <p>${newAccount ? `Already have an account? <a href="/auth/sign-in${query}">Sign in</a>`
        : `New to Draftopus? <a href="/auth/sign-up${query}">Create an account</a>`}</p>
      <p><a href="https://draftopus.com/reader">Read an excerpt</a></p>
    </footer>`, status, googleEnabled ? providerOrigin : undefined);
}

export function draftopusAccountPage({ email, active, licensePlan, billingAvailable, existingAccount }) {
  if (!email) return new Response(null, {
    status: 303, headers: { Location: '/auth/sign-in?next=account', 'Cache-Control': 'private, no-store' },
  });
  if (existingAccount) {
    return renderPage('Your Draftopus account', `<p class="muted">${escapeHtml(email)}</p>
      <p class="message" role="status">This email belongs to an existing account. Use your original Draftopus workspace or contact support to link your sign-in.</p>
      <div class="actions"><a class="action primary" href="https://nikola-novel-studio.morana-bloodline.chatgpt.site/#library">Open your original workspace</a></div>
      <footer><a href="/auth/logout">Sign out</a></footer>`, 409);
  }
  const action = active ? '<a class="action primary" href="/">Open Draftopus</a>'
    : billingAvailable ? '<a class="action primary" href="/checkout">Buy a lifetime license</a>' : '';
  return renderPage('Your Draftopus account', `<p class="muted">${escapeHtml(email)}</p>
    <dl class="membership" id="membership"><dt>Membership &amp; License</dt>
      <dd>${active ? licensePlan === 'timed' ? 'Time-limited access active' : licensePlan === 'lifetime' ? 'Lifetime license active' : 'Application access granted' : 'No active license'}</dd></dl>
    <div class="actions">${action}<a class="action" href="/demo">Read the demo</a></div>
    <footer>${active ? '<p><a href="/?settings=membership">Manage license and Cloud billing</a></p>' : ''}<p><a href="/auth/forgot-password">Reset password</a></p><p><a href="/auth/logout">Sign out</a></p></footer>`);
}
