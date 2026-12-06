// First-party account view. Keep the host-only auth cookie on app.draftopus.com;
// the website receives only the verified account summary, never auth tokens.
const websiteOrigins = new Set(['https://draftopus.com', 'https://www.draftopus.com']);
export async function websiteAccountApi(request, services) {
  const origin = request.headers.get('Origin');
  const headers = { 'Cache-Control': 'private, no-store', Vary: 'Origin, Cookie', 'X-Content-Type-Options': 'nosniff' };
  if (!websiteOrigins.has(origin)) return Response.json({ error: 'Website origin required.' }, { status: 403, headers });
  Object.assign(headers, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' });
  const json = (data, status = 200) => Response.json(data, { status, headers });
  const path = new URL(request.url).pathname;
  const methods = path === '/api/website-account' ? ['GET'] : path === '/api/website-account/logout' ? ['POST']
    : path === '/api/website-account/billing' ? ['GET', 'POST'] : [];
  if (!methods.length) return json({ error: 'Not found.' }, 404);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...headers,
    'Access-Control-Allow-Methods': methods.join(', '), 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600' } });
  if (!methods.includes(request.method)) return json({ error: 'Method not allowed.' }, 405);
  if (!services.session) return json({ error: 'Account sign-in is temporarily unavailable.' }, 503);
  try {
    // Sign-out must also work for an authenticated but unlinked old account.
    if (path.endsWith('/logout')) {
      await services.session.signOut();
      return services.session.withCookies(json({ signedOut: true }));
    }
    const state = await services.readAccount();
    if (!state) return services.session.withCookies(json({ authenticated: false }, 401));
    if (!state.account) return services.session.withCookies(json({ authenticated: true, linkingRequired: true, email: state.user.email }));
    if (state.error) return services.session.withCookies(json({ error: 'Your account could not be loaded. Contact support if this continues.' }, state.error.status >= 500 ? 503 : 403));
    if (path.endsWith('/billing')) {
      // Only the existing Paddle portal and invoice actions are exposed. No
      // purchase, license change, admin operation or arbitrary proxying.
      const invoice = request.method === 'GET' && new URL(request.url).searchParams.get('action') === 'invoice';
      if (request.method === 'GET' && !invoice) return json({ error: 'Choose a billing action.' }, 400);
      const result = await services.billing(state.account, invoice ? 'invoice' : 'portal');
      const data = result.status === 303 ? {url:result.headers.get("Location")} : await result.json();
      if (!result.ok && result.status !== 303) return services.session.withCookies(json({ error: data.error || 'Billing is unavailable.' }, result.status));
      const target = new URL(data.url);
      if (target.protocol !== 'https:' || target.username || target.password) throw new Error('Invalid billing link');
      return services.session.withCookies(json({ url: target.href }));
    }
    const membership = await services.membership(state.account);
    if (!membership.ok) return services.session.withCookies(json({ error: 'License details could not be loaded. Please try again.' }, membership.status >= 500 ? 503 : 403));
    const details = await membership.json();
    const profile = state.profile;
    return services.session.withCookies(json({ authenticated: true, account: { email: profile.email, displayName: profile.displayName,
      applicationAccess: profile.applicationAccess, license: profile.license }, membership: details.membership,
      cloud: { active: details.cloud.active, status: details.cloud.status, accessType: details.cloud.accessType,
        quotaBytes: details.cloud.quotaBytes, paidThrough: details.cloud.paidThrough, scheduledCancelAt: details.cloud.scheduledCancelAt,
        recoveryUntil: details.cloud.recoveryUntil, manageAvailable: details.cloud.manageAvailable },
      billingAvailable: details.billingAvailable, cloudPurchaseAvailable: details.cloudPurchaseAvailable }));
  } catch {
    return services.session.withCookies(json({ error: 'Account details are temporarily unavailable. Please try again.' }, 503));
  }
}
