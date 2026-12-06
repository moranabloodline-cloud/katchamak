export type LibraryAppearance = { icon?: string; color?: string };

export function validLibraryAppearance({ icon, color }: { icon?: unknown; color?: unknown }) {
  return (icon === undefined || typeof icon === 'string' && /^[a-z0-9-]{0,80}$/.test(icon)) &&
    (color === undefined || typeof color === 'string' && /^#[a-f0-9]{6}$/i.test(color));
}

/** Preserve array and item identities when an appearance change has no effect. */
export function updateLibraryAppearance<T extends LibraryAppearance & { id: string }>(items: T[], id: string, patch: LibraryAppearance): T[] {
  if (!validLibraryAppearance(patch)) return items;
  const current = items.find(item => item.id === id);
  if (!current) return items;
  const next = { ...current, ...patch };
  if (next.icon === current.icon && next.color === current.color) return items;
  return items.map(item => item === current ? next : item);
}
