import type { Novel } from './types';
import { projectImageSrc } from './project-image';
import { novelWords } from './utils';

export type LibraryProjectCard = Pick<Novel,
  'id' | 'title' | 'author' | 'icon' | 'color' | 'series' | 'seriesIndex' | 'archived' | 'demo' | 'createdAt' | 'updatedAt'
> & {
  cover?: Pick<Novel['cover'], 'bg' | 'icon'>;
  coverImage?: string;
  words: number;
};

export function libraryProjectCard(novel: Novel, coverImage = projectImageSrc(novel.gallery, novel.cover?.image)): LibraryProjectCard {
  const {id, title, author, icon, color, series, seriesIndex, archived, demo, createdAt, updatedAt, cover} = novel;
  return {id, title, author, icon, color, series, seriesIndex, archived, demo, createdAt, updatedAt,
    cover: cover && {bg: cover.bg, icon: cover.icon},
    coverImage, words: novelWords(novel)};
}

export function libraryOverviewPath(path: string, projects: readonly string[] = []) {
  const search = new URLSearchParams({ overview: '1' });
  if (projects.length) search.set('projects', projects.join(','));
  return path + (path.includes('?') ? '&' : '?') + search;
}

export function libraryStartupPath(path: string, hash: string) {
  const id = hash.startsWith('#workspace?') ? new URLSearchParams(hash.slice('#workspace?'.length)).get('project') : null;
  return libraryOverviewPath(path, id && /^[a-zA-Z0-9_-]{1,128}$/.test(id) ? [id] : []);
}
