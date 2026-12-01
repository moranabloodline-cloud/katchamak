const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export function sameLibraryValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((item, index) => sameLibraryValue(item, b[index]));
  if (record(a) && record(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length &&
      keys.every(key => Object.hasOwn(b, key) && sameLibraryValue(a[key], b[key]));
  }
  return false;
}

function indexIds(values: unknown[]) {
  const index = new Map<string, unknown>();
  for (const value of values) {
    if (!record(value) || typeof value.id !== 'string' || index.has(value.id)) return null;
    index.set(value.id, value);
  }
  return index;
}

function keyedList(path: readonly string[]) {
  if (path.length === 1) return path[0] === 'novels' || path[0] === 'collections';
  if (path[0] !== 'novels') return false;
  if (path[2] === 'sections') return path.length === 4 || path.at(-1) === 'children';
  return path.length === 3 && path[2] === 'trash';
}

// Merge independent insertions around common anchors. Competing orders of the
// same items require review. Keep the saved ordering for those items.
function combineOrder(local: string[], saved: string[], review: () => void) {
  const localIds = new Set(local), savedIds = new Set(saved);
  const common = saved.filter(id => localIds.has(id));
  if (!sameLibraryValue(common, local.filter(id => savedIds.has(id)))) {
    review();
    return [...saved, ...local.filter(id => !savedIds.has(id))];
  }
  const order: string[] = [];
  let a = 0, b = 0;
  for (const anchor of common) {
    while (saved[b] !== anchor) order.push(saved[b++]);
    while (local[a] !== anchor) order.push(local[a++]);
    order.push(anchor);
    a++; b++;
  }
  return [...order, ...saved.slice(b), ...local.slice(a)];
}

// A three-way merge works on JSON values. Only project, collection and note
// lists have ordering/identity rules here. Unrecognized arrays stay atomic.
// Overlapping changes use the saved value in the result for explicit review.
export function mergeLibraryVersions<T extends object>(base: T, local: T, saved: T) {
  let needsReview = false;
  const review = () => { needsReview = true; };

  function merge(previous: unknown, edited: unknown, stored: unknown, path: string[]): unknown {
    if (sameLibraryValue(edited, stored) || sameLibraryValue(previous, edited)) return stored;
    if (sameLibraryValue(previous, stored)) return edited;

    if (Array.isArray(previous) && Array.isArray(edited) && Array.isArray(stored) && keyedList(path)) {
      const before = indexIds(previous), mine = indexIds(edited), latest = indexIds(stored);
      if (before && mine && latest) {
        const items = new Map<string, unknown>();
        for (const id of new Set([...latest.keys(), ...mine.keys()])) {
          const next = merge(before.get(id), mine.get(id), latest.get(id), [...path, id]);
          if (next !== undefined) items.set(id, next);
        }
        const left = [...mine.keys()].filter(id => items.has(id));
        const right = [...latest.keys()].filter(id => items.has(id));
        const original = [...before.keys()].filter(id => items.has(id));
        const order = sameLibraryValue(left, original) ? right : sameLibraryValue(right, original) ? left :
          combineOrder(left, right, review);
        return order.map(id => items.get(id));
      }
    }

    if (record(previous) && record(edited) && record(stored)) {
      const entries: [string, unknown][] = [];
      // Link choices depend on offsets in the exact HTML text.
      const note = typeof previous.content === 'string' && Array.isArray(previous.children);
      if (note) {
        const prose = (v: Record<string, unknown>) => [v.content, v.linkChoices];
        const chosen = merge(prose(previous), prose(edited), prose(stored), []);
        const [content, linkChoices] = chosen as [unknown, unknown];
        if (content !== undefined) entries.push(['content', content]);
        if (linkChoices !== undefined) entries.push(['linkChoices', linkChoices]);
      }
      for (const key of new Set([...Object.keys(stored), ...Object.keys(edited)])) {
        if (note && (key === 'content' || key === 'linkChoices')) continue;
        const get = (v: Record<string, unknown>) => Object.hasOwn(v, key) ? v[key] : undefined;
        const a = get(edited), b = get(stored);
        const next = key === 'updatedAt' && typeof previous.id === 'string' &&
          typeof a === 'number' && typeof b === 'number' ? Math.max(a, b) :
          merge(get(previous), a, b, [...path, key]);
        if (next !== undefined) entries.push([key, next]);
      }
      return Object.fromEntries(entries);
    }

    review();
    return stored;
  }

  return {value: merge(base, local, saved, []) as T, needsReview};
}
