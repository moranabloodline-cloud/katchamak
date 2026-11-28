import assert from 'node:assert/strict';
import {Window} from 'happy-dom';

const browser = new Window({url:'https://draftopus.example/demo'});
for (const key of ['window','document','Element','KeyboardEvent','MutationObserver','requestAnimationFrame','cancelAnimationFrame']) {
  const value = browser[key];
  Object.defineProperty(globalThis, key, {configurable:true, value:typeof value === 'function' && !/^[A-Z]/.test(key) ? value.bind(browser) : value});
}
const {lockDemoControls} = await import('../src/lib/kachamak/demo-workspace.ts');
document.body.innerHTML = `
<div data-demo-workspace>
  <nav aria-label="Workspace sections"><button id="tab">Publish</button></nav>
  <button id="column">Add column</button>
  <button id="card">View a card</button>
  <div role="treeitem">
    <button id="expand">Expand</button>
    <button id="icon" aria-label="Change icon">Icon</button>
  </div>
  <button id="info" data-demo-view-action>Save information</button>
  <div data-demo-edit-action><button id="status">Status</button></div>
</div>
<button id="outside">Save</button>`;
const get = id => document.getElementById(id);
const stopLock = lockDemoControls();
for (const id of ['column','icon','status']) {
  const button = get(id);
  assert.equal(button.getAttribute('aria-disabled'), 'true');
  assert.equal(button.tabIndex, -1);
  assert(button.hasAttribute('data-demo-locked'));
  assert.equal(button.dispatchEvent(new browser.Event('pointerdown', {bubbles:true,cancelable:true})), false);
  assert.equal(button.dispatchEvent(new browser.KeyboardEvent('keydown', {bubbles:true,cancelable:true,key:'Enter'})), false);
}
for (const id of ['tab','card','expand','info','outside']) {
  const button = get(id);
  assert(!button.hasAttribute('data-demo-locked'));
  assert.equal(button.dispatchEvent(new browser.Event('click', {bubbles:true,cancelable:true})), true);
}

const menu = document.createElement('div');
menu.setAttribute('role', 'menu');
menu.innerHTML = '<div role="menuitem" id="move" tabindex="0">Move right</div>';
document.body.append(menu);
await browser.happyDOM.whenAsyncComplete();
assert.equal(get('move').getAttribute('aria-disabled'), 'true');
assert.equal(get('move').tabIndex, -1);
stopLock();
assert(!get('move').hasAttribute('aria-disabled'));
assert.equal(get('move').tabIndex, 0);
assert(!get('column').hasAttribute('data-demo-locked'));
await browser.happyDOM.close();
console.log('Demo edit controls show their locked state and skip keyboard focus while navigation stays available.');
