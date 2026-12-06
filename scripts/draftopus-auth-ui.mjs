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
  .support-message{display:grid;gap:5px}.support-message p{font-size:.9rem}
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
  .recovery{margin-top:20px;padding-top:15px;border-top:1px solid var(--line)}
  .recovery h2{font:700 1.15rem Georgia,serif;margin:0 0 8px}
  .recovery-status{font-size:.9rem;margin-top:8px}
  .recovery ul{list-style:none;display:grid;gap:8px;padding:0;margin:12px 0 0}
  .recovery li{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px}
  .recovery li span{overflow-wrap:anywhere;min-width:0}
  .recovery button:disabled{opacity:.6;cursor:default}
`;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function renderPage(title, content, status = 200, providerOrigin, recovery = false) {
  const oauthOrigins = typeof providerOrigin === 'string' && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(providerOrigin)
    ? ` ${providerOrigin} https://accounts.google.com` : '';
  return new Response(`<!doctype html>
  <html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="robots" content="noindex,nofollow"><title>${title} · Draftopus</title><style>${styles}</style>
  </head><body><main>
    <a class="brand" href="https://draftopus.com"><img src="/draftopus-logo-small.webp" alt="" width="32" height="32">Draftopus</a>
    <section aria-labelledby="auth-title"><h1 id="auth-title">${title}</h1>${content}</section>
    <footer><a href="https://draftopus.com/terms.html">Terms</a> · <a href="https://draftopus.com/privacy.html">Privacy</a> · <a href="https://draftopus.com/refunds.html">Refunds</a> · <a href="/support">Contact</a></footer>
  </main></body></html>`, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      // Same-origin form posts need a non-null Origin for the server's CSRF check.
      'Referrer-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': `default-src 'none'; base-uri 'none'; form-action 'self'${oauthOrigins}; frame-ancestors 'none'; img-src 'self'; style-src 'unsafe-inline'${recovery ? "; script-src 'self'; connect-src 'self'" : ''}`,
    },
  });
}

export const readAuthDestination = value => ['demo', 'account', 'membership', 'website'].includes(value) ? value : '';

const publicHomeStyles = `
  .public-home{display:block;place-items:normal;padding:0}
  .public-home .shell{width:min(100% - 2.5rem,66rem);margin-inline:auto}
  .public-home header{border-bottom:1px solid var(--line)}
  .public-home .bar,.public-home .links{display:flex;align-items:center;flex-wrap:wrap;gap:1.25rem}
  .public-home .bar{justify-content:space-between;min-height:4.25rem;padding-block:.6rem}
  .public-home .brand{margin:0;font-size:1.4rem;gap:.5rem}
  .public-home .links{font-size:.92rem}
  .public-home .links a{color:var(--muted);text-decoration:none}
  .public-home .links a:hover{text-decoration:underline;color:var(--ink)}
  .public-home section{border:0;border-radius:0;padding:0;background:transparent;box-shadow:none}
  .public-home .hero{display:grid;grid-template-columns:1fr 1.1fr;align-items:center;
    gap:clamp(2rem,5vw,4.5rem);padding-block:clamp(2.5rem,6vw,5rem)}
  .public-home h1{font:700 clamp(2.45rem,4.65vw,3.75rem)/1.04 Georgia,serif;letter-spacing:-.04em;margin-bottom:1.25rem}
  .public-home h1 em{display:block;color:var(--accent);font-weight:500}
  .public-home .intro{font-size:1.08rem;color:var(--muted);max-width:39ch}
  .public-home .note,.public-home figcaption{font-size:.88rem;color:var(--muted)}
  .public-home .note{margin-top:.75rem}
  .public-home figure{margin:0;min-width:0}
  .public-home figure img{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:.65rem}
  .public-home figcaption{margin-top:.5rem}
  .public-home .prices{border-top:1px solid var(--line);padding-block:clamp(1.75rem,4vw,3rem)}
  .public-home h2{margin:0 0 1.25rem;font:700 1.75rem/1.2 Georgia,serif}
  .public-home .plans{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
  .public-home article{padding:clamp(1.15rem,3vw,1.65rem);border:1px solid var(--line);background:var(--panel);border-radius:.65rem}
  .public-home h3{margin:0;font-size:1.06rem}
  .public-home .price{margin:.45rem 0 .75rem;font-size:.95rem;color:var(--muted)}
  .public-home .price strong{font:700 2rem/1.1 Georgia,serif;color:var(--ink);margin-right:.25rem}
  .public-home article p:last-child{color:var(--muted);max-width:52ch}
  .public-home footer{margin:0;padding-block:1.15rem 1.75rem}
  @media(max-width:44rem){.public-home .hero,.public-home .plans{grid-template-columns:1fr}
    .public-home figure{max-width:32rem}.public-home .intro{max-width:none}}
  @media(max-width:24rem){.public-home .shell{width:calc(100% - 2rem)}.public-home .bar,.public-home .links{gap:.8rem}}
`;

export function draftopusPublicHome(request) {
  const headers = {
    'Cache-Control': 'private, no-store',
    'Content-Type': 'text/html; charset=utf-8',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; img-src 'self'; style-src 'unsafe-inline'",
  };
  if (request.method === 'HEAD') return new Response(null, { headers });
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
  return new Response(`<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Draftopus — Writing workspace and pricing</title>
  <meta name="description" content="Write, organize and export your manuscript in Draftopus. Explore the read-only demo, the €20 lifetime license and optional €5 monthly Cloud storage.">
  <style>${styles}${publicHomeStyles}</style>
</head><body class="public-home">
  <header><div class="shell bar">
    <a class="brand" href="https://draftopus.com"><img src="/draftopus-logo-small.webp" alt="" width="32" height="32">Draftopus</a>
    <nav class="links" aria-label="Product"><a href="https://draftopus.com/#tour">Product tour</a><a href="#pricing">Pricing</a></nav>
  </div></header>
  <main class="shell">
    <section class="hero" aria-labelledby="overview">
      <div><h1 id="overview">Write the book. <em>Build its world.</em></h1>
        <p class="intro">Keep the manuscript, its people and its places in one writing workspace. Plan your story, build its world and prepare your book for publication.</p>
        <div class="actions"><a class="action primary" href="/auth/sign-up">Create account</a><a class="action" href="/auth/sign-in">Sign in</a></div>
        <p class="note">A free account opens the read-only demo.</p>
      </div>
      <figure><img src="/draftopus-canvas-preview.webp" srcset="/draftopus-canvas-mobile.webp 640w, /draftopus-canvas-preview.webp 1152w" sizes="(max-width: 36rem) calc(100vw - 2rem), 32rem" alt="Draftopus Canvas showing the novel’s chapters, characters and places." width="1152" height="734" decoding="async"><figcaption><i>Morrigan’s Ocean</i> in Draftopus Canvas</figcaption></figure>
    </section>
    <section class="prices" id="pricing" aria-labelledby="pricing-title">
      <h2 id="pricing-title">Pricing</h2>
      <div class="plans">
        <article><h3>Draftopus Lifetime</h3><p class="price"><strong>€20</strong> one time, plus applicable taxes</p>
          <p>Write, organize and export projects on your device. Your lifetime license includes all editing tools. Cloud is optional.</p></article>
        <article><h3>Draftopus Cloud</h3><p class="price"><strong>€5</strong> per month, plus applicable taxes</p>
          <p>Sync selected projects between devices and recover earlier versions. Your licensed account shares 10 GB across its Cloud projects. Cancel renewal anytime.</p></article>
      </div>
    </section>
  </main>
  <footer><nav class="shell links" aria-label="Policies and support">
    <a href="https://draftopus.com/terms.html">Terms</a><a href="https://draftopus.com/privacy.html">Privacy</a>
    <a href="https://draftopus.com/refunds.html">Refunds</a><a href="/support">Contact</a>
  </nav></footer>
</body></html>`, { headers });
}
export const authDestinationQuery = value => readAuthDestination(value) ? '?next=' + value : '';

// Keeping the receiving mailbox server-side lets customers contact the operator without signing in.
export async function draftopusSupport(request, env) {
  const page = (message='',status=200) => renderPage('Contact Draftopus', `<p class="muted">For account, project or privacy requests, send the team a message. For a payment or refund, contact <a href="https://paddle.net">Paddle buyer support</a>.</p>
    ${message ? '<p class="message" role="status">'+escapeHtml(message)+'</p>' : ''}
    <form class="fields" method="post" action="/support">
      <label>Your email<input required type="email" maxlength="254" name="email" autocomplete="email"></label>
      <div class="support-message">
        <label for="support-message">Message</label>
        <p class="muted" id="support-message-help">Describe what happened, what you expected, and the steps to reproduce it. Include your device and browser. For a checkout issue, include the offer and order reference if you have one. Keep passwords, verification codes, and card details out of the message.</p>
        <textarea id="support-message" required minlength="10" maxlength="3000" name="message" aria-describedby="support-message-help"></textarea>
      </div>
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

const originalWorkspace = 'https://nikola-novel-studio.morana-bloodline.chatgpt.site/#library';

export function draftopusAuthPage({ mode, next, googleEnabled, providerOrigin, error, status = 200, checkoutOffer, checkoutRequiresSwitch }) {
  const destination = readAuthDestination(next);
  const query = authDestinationQuery(destination);
  const offerName = checkoutOffer === 'cloud' ? 'Draftopus Cloud' : checkoutOffer === 'lifetime' ? 'Draftopus Lifetime' : '';
  const offerSummary = offerName ? `<p class="message">Selected offer <strong>${offerName}</strong></p>` : '';
  if (mode === 'forgot-password' || mode === 'reset-password') {
    const resetting = mode === 'reset-password';
    return renderPage(resetting ? 'Enter your recovery code' : 'Reset your password', `<p class="muted">${resetting
      ? 'If your address has a Draftopus account, check your email for a one-time code.'
      : 'Enter the email address you use for Draftopus. We’ll send you a recovery code.'}</p>
      ${error ? `<p class="message" role="alert">${escapeHtml(error)}</p>` : ''}
      <form class="fields" method="post" action="/auth/${mode}${query}">
        <label>Email address<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
        ${resetting ? '<label>Recovery code<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" maxlength="10" required></label><label>New password<input name="password" type="password" minlength="8" maxlength="128" autocomplete="new-password" required></label>' : ''}
        <button class="action primary full" type="submit">${resetting ? 'Save new password' : 'Send recovery code'}</button></form>
      <footer>${resetting ? `<p><a href="/auth/forgot-password${query}">Request a new code</a></p>` : ''}<a href="/auth/sign-in${query}">Back to sign in</a></footer>`, status);
  }
  if (mode === 'password-updated') return renderPage('Password updated', `<p>Sign in with your new password to reopen your account.</p><div class="actions"><a class="action primary" href="/auth/sign-in${query}">Sign in</a></div>`, status);
  if (mode === 'check-email') {
    return renderPage('Check your email', `${offerSummary}<p class="muted">If registration can proceed, you’ll receive a confirmation link. Open it in this browser to finish creating your account${offerName ? ' and return to checkout' : ''}.</p>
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
  const title = newAccount ? 'Create your Draftopus account' : offerName ? 'Sign in to continue checkout' : 'Sign in to Draftopus';
  const intro = offerName
    ? newAccount ? 'Create a free account to continue to checkout.' : 'Sign in with your Draftopus account to continue with your selected offer.'
    : newAccount ? 'Create a free account to explore the read-only demo. A lifetime license unlocks project editing.'
      : destination === 'website' ? 'Sign in to view your account and license on the Draftopus website. Open the app whenever you choose.'
      : 'Open your account, writing workspace, and license.';
  return renderPage(title, `${offerSummary}<p class="muted">${intro}</p>
    ${error ? `<p class="message" role="alert">${escapeHtml(error)}</p>` : ''}
    ${googleEnabled ? `<form class="actions" method="post" action="/auth/google${submitQuery}"><button class="action full" type="submit">Continue with Google</button></form>
      <div class="alternative">or use email</div>` : ''}
    <form class="fields" method="post" action="/auth/${route}${submitQuery}">
      <label>Email address<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
      <label>Password${newAccount ? '<span>Use at least 8 characters.</span>' : ''}
        <input type="password" name="password" autocomplete="${newAccount ? 'new-password' : 'current-password'}" ${newAccount ? 'minlength="8"' : ''} maxlength="128" required></label>
      <button class="action primary full" type="submit">${label}</button>
    </form>
    <footer>
      ${newAccount ? '' : `<p><a href="/auth/forgot-password${query}">Forgot password?</a></p>`}
      ${checkoutRequiresSwitch
        ? `<form method="post" action="/auth/logout${query}"><button class="action full" type="submit">Sign out and create an account</button></form>`
        : `<p>${newAccount ? `Already have an account? <a href="/auth/sign-in${query}">Sign in</a>`
          : `New to Draftopus? <a href="/auth/sign-up${query}">Create an account</a>`}</p>`}
      ${offerName && !newAccount ? `<p>If you only used a <a href="${originalWorkspace}">previous hosted workspace</a> or your sign-in still needs linking, <a href="/support">contact Draftopus support</a> and mention your offer and original workspace.</p>` : ''}
      <p><a href="https://draftopus.com/account">Back to the website</a></p>
      <p><a href="https://draftopus.com/reader">Read an excerpt</a></p>
    </footer>`, status, googleEnabled ? providerOrigin : undefined);
}

export function draftopusAccountPage({ email, active, licensePlan, billingAvailable, existingAccount, recoveryAccountId, deletionAccountId }) {
  if (!email) return new Response(null, {
    status: 303, headers: { Location: '/auth/sign-in?next=account', 'Cache-Control': 'private, no-store' },
  });
  if (existingAccount) {
    return renderPage('Your Draftopus account', `<p class="muted">${escapeHtml(email)}</p>
      <p class="message" role="status">This email belongs to an existing account. Use your original Draftopus workspace or contact support to link your sign-in.</p>
      <div class="actions"><a class="action primary" href="${originalWorkspace}">Open your original workspace</a></div>
      <footer><a href="/auth/logout">Sign out</a></footer>`, 409);
  }
  const action = active ? '<a class="action primary" href="/">Open Draftopus</a>'
    : billingAvailable ? '<a class="action primary" href="/checkout">Buy a lifetime license</a>' : '';
  const recovery = Boolean(!active && recoveryAccountId);
  return renderPage('Your Draftopus account', `<p class="muted">${escapeHtml(email)}</p>
    <dl class="membership" id="membership"><dt>Membership &amp; License</dt>
      <dd>${active ? licensePlan === 'timed' ? 'Time-limited access active' : licensePlan === 'lifetime' ? 'Lifetime license active' : 'Application access granted' : 'No active license'}</dd></dl>
    <div class="actions">${action}<a class="action" href="/demo">Read the demo</a></div>
    ${recovery ? `<div class="recovery" role="region" aria-labelledby="cloud-recovery-title" data-recovery-account="${escapeHtml(recoveryAccountId)}">
      <h2 id="cloud-recovery-title">Cloud project downloads</h2>
      <p class="muted">Download the latest synced copy of each project with its attachments.</p>
      <p class="recovery-status" data-recovery-status role="status">Loading Cloud projects…</p>
      <ul data-recovery-projects></ul>
    </div><script src="/account-cloud-recovery.js" defer></script>` : ''}
    ${deletionAccountId ? `<details class="recovery"><summary>Delete account</summary>
      <section data-account-deletion="${escapeHtml(deletionAccountId)}">
        <h2>Danger Zone</h2><p>Permanent actions that cannot be undone.</p>
        <ul data-consequences></ul>
        <details><summary>Export projects before deleting</summary><h3>On this device</h3><ul data-export-device>Loading…</ul>
          <h3>Cloud copies</h3><ul data-export-cloud>Loading…</ul></details>
        <form method="post"><label>Type <strong>DELETE</strong> to confirm.<input name="confirmation" autocomplete="off" required></label>
          <div data-code hidden><label>One-time code sent to ${escapeHtml(email)}<input name="code" autocomplete="one-time-code" inputmode="numeric" maxlength="10"></label>
            <button type="button" class="action" data-resend>Send a new code</button></div>
          <div class="actions"><button type="submit" class="action" disabled>Send verification code</button></div>
        </form><p role="status" class="recovery-status"></p>
      </section>
    </details><script src="/account-deletion-page.js" defer></script>` : ''}
    <footer>${active ? '<p><a href="/?settings=membership">Manage license and Cloud billing</a></p>' : ''}<p><a href="/auth/forgot-password">Reset password</a></p><p><a href="/auth/logout">Sign out</a></p></footer>`, 200, undefined, recovery||Boolean(deletionAccountId));
}
