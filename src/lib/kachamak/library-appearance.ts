export type LibraryAppearance = { icon?: string; color?: string };

export function validLibraryAppearance({ icon, color }: { icon?: unknown; color?: unknown }) {
  return (icon === undefined || typeof icon === 'string' && /^[a-z0-9-]{0,80}$/.test(icon)) &&
    (color === undefined || typeof color === 'string' && /^#[a-f0-9]{6}$/i.test(color));
}
