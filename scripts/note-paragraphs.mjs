const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decodeEntity(entity, key) {
  if (Object.hasOwn(entities, key)) return entities[key];
  if (!key.startsWith('#')) return entity;
  const hex = key.toLowerCase().startsWith('#x');
  const code = Number.parseInt(key.slice(hex ? 2 : 1), hex ? 16 : 10);
  return code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff) ? String.fromCodePoint(code) : entity;
}

// Extract text from editor HTML. A '>' inside a quoted attribute does not end its tag.
export function paragraphs(html) {
  if (typeof html !== 'string') return [];
  return html
    .replace(/<!--[\s\S]*?(?:-->|$)/g, '')
    .replace(/<(script|style|iframe|object|template|svg)\b[\s\S]*?(?:<\/\1\s*>|$)/gi, '')
    .replace(/<\/?([a-z][\w:-]*)\b(?:[^<>"']|"[^"]*"|'[^']*')*(?:>|$)/gi, (tag, name) => {
      if (name.toLowerCase() === 'br' || /^<\/(?:blockquote|div|h[1-6]|li|p|pre|tr)\b/i.test(tag)) return '\n';
      return /^<\/(?:td|th)\b/i.test(tag) ? ' ' : '';
    })
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, decodeEntity)
    .split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}
