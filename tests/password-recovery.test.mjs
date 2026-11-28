import test from 'node:test';
import assert from 'node:assert/strict';
import { handleDraftopusAuth } from '../scripts/draftopus-auth-session.mjs';

const origin = 'https://app.draftopus.com';
const email = 'writer@example.test';
function form(page, values, from = origin) {
  return new Request(origin + '/auth/' + page, {
    method: 'POST', headers: { Origin: from }, body: new URLSearchParams(values),
  });
}
test('password recovery uses the existing account and requires a valid one-time code', async () => {
  const calls = [];
  const auth = {
    resetPasswordForEmail: async (address, options) => { calls.push([address, options.redirectTo]); return {}; },
    verifyOtp: async args => ({ error: args.type === 'recovery' && args.email === email && args.token === '123456' ? null : {status: 400} }),
    updateUser: async args => { calls.push(['update', Object.keys(args)]); return {}; },
  };
  const session = {config: {origin}, client: {auth}, signOut: async () => {calls.push('sign out');}};
  const reset = async (code, from) => handleDraftopusAuth(form('reset-password', {email, password:'a synthetic example', code}, from), session);
  const response = await handleDraftopusAuth(form('forgot-password', {email}), session);
  assert.equal(response.headers.get('Location'), '/auth/reset-password');
  assert.deepEqual(calls, [[email, origin + '/auth/callback']]);
  assert.equal((await reset('000000')).status, 400);
  assert.equal((await reset('123456','https://other.example.test')).status, 403);
  assert.equal(calls.length, 1);
  const done = await reset('123456');
  assert.match(await done.text(), /Password updated/);
  assert.deepEqual(calls.slice(1), [['update', ['password']], 'sign out']);
});
