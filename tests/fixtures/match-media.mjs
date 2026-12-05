/** A complete MediaQueryList fixture for responsive React subscriptions. */
export function mockMatchMedia(matches = false) {
  return query => ({
    matches: typeof matches === 'function' ? matches(query) : matches,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() { return true; },
  });
}
