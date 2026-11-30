import {directImageLink} from './editor-media';
import {pastedSourceStyle, sourceAspectRatio, sourceFlowAttribute, sourceLength, sourceObjectPosition, sourceRadius, sourceSizeAttribute} from './paste-source-layout';
import {sourceThemeAttribute} from './paste-source-hints';

export const layoutAttribute = 'data-draftopus-layout';
const columnsAttribute = 'data-draftopus-columns';
const layouts = ['grid', 'card', 'callout', 'caption', 'table', 'bar', 'metric', 'chart', 'chart-row', 'chart-label', 'bar-track', 'photo-row', 'citation', 'shape',
  'segmented-report', 'segmented-chart', 'segmented-entry', 'segmented-label', 'segmented-strip', 'segmented-track', 'segmented-fill'];
export const pastedDocumentAttribute = 'data-draftopus-paste';

export const pastedImageFormatAttribute = 'data-draftopus-image-format';
export const pastedLayoutAttributes = [layoutAttribute, columnsAttribute, sourceFlowAttribute, sourceSizeAttribute,
  sourceThemeAttribute, pastedImageFormatAttribute, 'data-editor-line-height', 'width', 'height', 'scope', 'alt', 'span'];

export function pastedImageSize(element: Element, declarations: string) {
  const style=element.ownerDocument.createElement('span').style;
  style.cssText=declarations.replace(/^\s*;+/, '').trim();
  const width = Number(element.getAttribute('width'));
  const height = Number(element.getAttribute('height'));
  return {
    width: width > 0 && width <= 8192 ? Math.round(width) : undefined,
    height: height > 0 && height <= 8192 ? Math.round(height) : undefined,
    cssWidth: sourceLength(style.width || element.getAttribute('width') || '', 2400, 100),
    cssHeight: sourceLength(style.height || element.getAttribute('height') || '', 2400, 100),
    cssMaxWidth: sourceLength(style?.maxWidth || '', 2400, 100),
    aspectRatio: sourceAspectRatio(style.aspectRatio),
    objectFit: ['contain','cover','fill','scale-down','none'].includes(style?.objectFit) ? style.objectFit : '',
    objectPosition: sourceObjectPosition(style.objectPosition),
    borderRadius: sourceRadius(style.borderRadius),
    alignment: style?.float || element.getAttribute('align') || '',
  };
}

function gridColumns(style: CSSStyleDeclaration, children: number) {
  if (!style.gridTemplateColumns || style.gridTemplateColumns === 'none') return Math.min(children, 3);
  const repeated = /^repeat\(\s*([2-6])\s*,/.exec(style.gridTemplateColumns);
  if (repeated) return Number(repeated[1]);
  const tracks = style.gridTemplateColumns.replace(/\([^)]*\)/g, '').trim().split(/\s+/).length;
  return Math.min(children, tracks > 1 ? tracks : 3, 6);
}

function layoutOf(element: HTMLElement, source: CSSStyleDeclaration, style: CSSStyleDeclaration, grid: boolean) {
  const native = element.getAttribute(layoutAttribute);
  if (native && layouts.includes(native)) {
    const columns = Number(element.getAttribute(columnsAttribute));
    return { kind: native, columns: Number.isInteger(columns) && columns >= 2 && columns <= 6 ? columns : undefined };
  }
  const component = element.getAttribute('data-d-component');
  const children = Array.from(element.children).filter(child => !child.matches('style,[hidden],[aria-hidden="true"]'));
  if (component === 'grid-item') return { kind: 'card' };
  if (component === 'caption' && !element.closest('p,th,td')) return { kind: 'caption' };
  if (component === 'badge' && element.closest('[data-d-component="popover-trigger"]')) return { kind: 'citation' };
  if (element.matches('aside,[role="note"],[role="alert"]')) return { kind: 'callout' };
  if (grid) {
    return { kind: 'grid', columns: gridColumns(source, Math.max(2, children.length)) };
  }
  if (element.matches('div,span') && !element.textContent?.trim() &&
    children.every(child=>child.matches('div,span')) &&
    (style.height || style.minHeight || style.aspectRatio && style.width)) {
    if (!children.length && style.backgroundColor && sourceLength(source.height, 32) &&
      /^\d+(?:\.\d+)?%$/.test(style.width)) return {kind:'bar'};
    return {kind:'shape'};
  }
}

/** Retain the original structure and validated presentation properties. */
export function pastedEditorialFormat(element: HTMLElement, declarations: string) {
  const source = element.ownerDocument.createElement('span').style;
  const style = element.ownerDocument.createElement('span').style;
  source.cssText = declarations.replace(/^\s*;+/, '').trim();
  const {attributes,flow} = pastedSourceStyle(element,source,style);
  const layout = layoutOf(element, source, style, flow==='grid');
  if (layout) {
    attributes[layoutAttribute] = layout.kind;
    if (layout.columns) attributes[columnsAttribute] = String(layout.columns);
  }
  if (['left', 'center', 'right', 'justify', 'start', 'end'].includes(source.textAlign)) style.textAlign = source.textAlign;
  if (element.matches('table,td,th,col,colgroup') || layout?.kind === 'bar') {
    style.width = sourceLength(source.width || element.getAttribute('width')?.replace(/^\d+$/, '$&px') || '', 2400, 100);
  }
  if (element.matches('table')) {
    if (['collapse','separate'].includes(source.borderCollapse)) style.borderCollapse = source.borderCollapse;
    const spacing = source.borderSpacing || element.getAttribute('cellspacing')?.replace(/^\d+$/, '$&px') || '';
    const lengths = spacing.trim().split(/\s+/).map(length => sourceLength(length, 32));
    if (lengths.length <= 2 && lengths.every(Boolean)) style.borderSpacing = lengths.join(' ');
    if (['auto','fixed'].includes(source.tableLayout)) style.tableLayout = source.tableLayout;
  }
  if (element.matches('col,colgroup')) {
    const span = Number(element.getAttribute('span'));
    if (Number.isInteger(span) && span > 1 && span <= 1000) attributes.span = String(span);
  }
  if (element.matches('caption') && ['top','bottom'].includes(source.captionSide)) style.captionSide = source.captionSide;
  if (element.matches('td,th')) {
    for (const side of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] as const) {
      style[side] = sourceLength(source[side], 24);
    }
  }
  if (element.matches('th')) {
    const scope = element.getAttribute('scope');
    if (scope && ['row', 'col', 'rowgroup', 'colgroup'].includes(scope)) attributes.scope = scope;
  }
  return { css: style.cssText, attributes };
}

export function pastedProgress(source: Element) {
  const min = Number(source.getAttribute('min') || source.getAttribute('aria-valuemin') || 0);
  const max = Number(source.getAttribute('max') || source.getAttribute('aria-valuemax') || 1);
  const value = Number(source.getAttribute('value') ?? source.getAttribute('aria-valuenow'));
  if (!source.hasAttribute('value') && !source.hasAttribute('aria-valuenow') ||
      ![value,min,max].every(Number.isFinite) || max <= min || value < min || value > max)return;
  const doc = source.ownerDocument;
  const container = doc.createElement('div'), label = doc.createElement('p'), bar = doc.createElement('div');
  label.textContent = source.getAttribute('aria-valuetext') || source.textContent?.trim() || (source.getAttribute('aria-label') ? source.getAttribute('aria-label') + ' · ' : '') + value + ' / ' + max;
  bar.setAttribute(layoutAttribute,'bar');
  bar.style.width = ((value-min) / (max-min) * 100).toFixed(2) + '%';
  container.append(label,bar);
  return container;
}

export function finishPastedEditorialLayout(root: ParentNode) {
  for (const table of root.querySelectorAll('table')) {
    if (table.parentElement?.getAttribute(layoutAttribute) === 'table' || table.closest('td,th')) continue;
    const container = table.ownerDocument.createElement('div');
    container.setAttribute(layoutAttribute, 'table');
    table.replaceWith(container);
    container.append(table);
  }
}

const textOf = (element: Element | null | undefined) => element?.textContent?.trim() ?? '';
const blockHeadings = 'h1,h2,h3,h4,h5,h6';
const metricValue = /^(?:[€$£¥]\s*)?[+-]?\d(?:[\d.,\s]*\d)?(?:\s*[%€$£¥]|\s+[\p{L}²³]+(?:\s+[\p{L}²³]+)?)?$/u;
const markLayout = (element: Element, layout: string) => element.setAttribute(layoutAttribute, layout);

function segmentedHeading(header: Element | undefined) {
  if (!header?.matches('div')) return;
  const [label,...suffix] = Array.from(header.children);
  const score = suffix.pop();
  if (!label?.matches('p') || !score?.matches(blockHeadings) ||
    suffix.length>1 || suffix.some(spacer=>!spacer.matches('div:empty'))) return;
  const emphasis = label.querySelector('strong,b');
  const percentage = /^(\d{1,3}(?:\.\d+)?)\s*%$/.exec(textOf(score));
  if (!emphasis || !textOf(label) || textOf(label) !== textOf(emphasis) ||
    !percentage || Number(percentage[1]) > 100) return;
  return {header,score,spacer:suffix[0],value:Number(percentage[1])};
}

type SegmentedTrack = {track: Element; fill: HTMLElement};

function exportedSegmentedRow(row: Element) {
  if (!row.matches('div') || row.hasAttribute(layoutAttribute)) return;
  const [header,strip,...details] = Array.from(row.children);
  const heading = segmentedHeading(header);
  if (!heading || !strip?.matches('div') || details.some(detail=>!detail.matches('p,hr,blockquote')) ||
    strip.matches('[style],['+layoutAttribute+']') || strip.querySelector('[style],['+layoutAttribute+']') ||
    strip.childElementCount < 2 || strip.childElementCount > 24 || textOf(strip)) return;

  // This export keeps the original three nested divs of every segment,
  // including the empty end cells, even when all presentation is stripped.
  const tracks: SegmentedTrack[] = [];
  for (const cell of strip.children) {
    const track = cell.firstElementChild;
    const fill = track?.firstElementChild;
    if (!cell.matches('div') || cell.childElementCount !== 1 ||
      !track?.matches('div') || track.childElementCount !== 1 || !fill?.matches('div:empty')) return;
    tracks.push({track,fill:fill as HTMLElement});
  }
  return {...heading,row,strip,tracks,hasDetails:details.length>0};
}

function applySegmentedChart(group: Element, rows: NonNullable<ReturnType<typeof exportedSegmentedRow>>[]) {
  markLayout(group,'segmented-chart');
  const report = group.parentElement;
  if (report && !report.hasAttribute(layoutAttribute) && Array.from(report.children).some(el=>el.matches(blockHeadings))) {
    markLayout(report,'segmented-report');
  }
  for (const {row,header,strip,score,tracks,spacer,hasDetails,value} of rows) {
    if (hasDetails) markLayout(row,'segmented-entry');
    markLayout(header,'segmented-label');
    markLayout(strip,'segmented-strip');
    const number = score.ownerDocument.createElement('span');
    for (const attr of score.attributes) number.setAttribute(attr.name,attr.value);
    number.append(...score.childNodes);
    score.replaceWith(number);
    spacer?.remove();
    tracks.forEach(({track,fill},index)=>{
      markLayout(track,'segmented-track');
      markLayout(fill,'segmented-fill');
      fill.style.width = Number(Math.max(0,Math.min(100,value*tracks.length-index*100)).toFixed(4))+'%';
    });
  }
}

/** Restyle an exported chart before cleanup discards its unstyled segments.
 * A prose list of labels and percentages alone has no segment structure. */
export function restorePastedSegmentedReports(root: HTMLElement) {
  for (const group of [root,...root.querySelectorAll('div:not(['+layoutAttribute+'])')]) {
    const children = Array.from(group.children);
    const caption = children.at(-1);
    if (caption?.matches('p,span') && !caption.querySelector(blockHeadings+',div,table')) children.pop();
    if (!children.length || children.length > 32) continue;
    const rows = children.map(exportedSegmentedRow);
    if (!rows.every((row): row is NonNullable<typeof row> => !!row)) continue;
    const count = rows[0].tracks.length;
    if (!rows.every(row=>row.tracks.length===count)) continue;

    applySegmentedChart(group,rows);
  }
}

function flattenedConflictRow(row: Element) {
  if (!row.matches('div') || row.hasAttribute(layoutAttribute)) return;
  const [header,conflict,evidence] = Array.from(row.children);
  const heading = segmentedHeading(header);
  if (!heading || row.childElementCount !== 3 || !conflict?.matches('p') || !evidence?.matches('p') ||
    !/^Conflict:\s*\S/i.test(textOf(conflict)) || !/^Evidence:\s*\S/i.test(textOf(evidence))) return;
  return {...heading,row,conflict};
}

function restoreFlattenedConflictChart(group: Element, children: Element[]) {
  const title = group.previousElementSibling;
  if (!title?.matches(blockHeadings) || !/^(?:\d+[.)]\s*)?(?:external|internal) conflicts$/i.test(textOf(title))) return false;
  const caption = children.at(-1);
  const entries = caption?.matches('p,span') ? children.slice(0,-1) : children;
  if (entries.length < 2 || entries.length > 32) return false;
  const rows = entries.map(flattenedConflictRow);
  if (!rows.every((row): row is NonNullable<typeof row> => !!row)) return false;

  // The Conflict Analysis export can omit the entire strip. Its two sections
  // have repeated label/score, Conflict and Evidence blocks and ten score segments.
  const doc = group.ownerDocument;
  applySegmentedChart(group,rows.map(({conflict,...entry})=>{
    const strip = doc.createElement('div');
    const tracks = Array.from({length:10},()=>{
      const cell = doc.createElement('div'), track = doc.createElement('div'), fill = doc.createElement('div');
      track.append(fill);
      cell.append(track);
      strip.append(cell);
      return {track,fill};
    });
    conflict.before(strip);
    return {...entry,strip,tracks,hasDetails:true};
  }));
  return true;
}

function metricCard(card: Element) {
  const [label, value, detail] = Array.from(card.children);
  const number = textOf(value);
  return card.matches('div') && card.childElementCount <= 3 && label?.matches('span') &&
    value?.matches(blockHeadings) && (!detail || detail.matches('span')) &&
    !!textOf(label) && number.length <= 40 && metricValue.test(number);
}

function photoRow([photo, description]: Element[]) {
  if (!photo.matches('div,figure') || !description.matches('div') ||
    photo.querySelector('p,figcaption,table,'+blockHeadings) || description.childElementCount !== 2) return false;
  const [title, caption] = Array.from(description.children);
  const emphasis = title.querySelector('strong,b');
  if (!title.matches('p') || !caption.matches('p') || !emphasis || !textOf(emphasis) ||
    textOf(title) !== textOf(emphasis) || !textOf(caption) || description.querySelector('img,table')) return false;
  const images=photo.querySelectorAll('img');
  if (images.length) return images.length===1;
  const links=Array.from(photo.querySelectorAll('a[href]'));
  return links.length > 0 && links.length <= 2 &&
    links.filter(link=>directImageLink(link.getAttribute('href'))).length===1;
}

function chartRow(row: Element) {
  const [labels, track] = Array.from(row.children);
  if (!row.matches('div') || row.childElementCount > 2 || !labels?.matches('div') ||
    labels.childElementCount !== 2) return;
  const [name, value] = Array.from(labels.children);
  if (!name.matches('p') || !value.matches('p') || !textOf(name) || !textOf(value) ||
    labels.querySelector('img,table,br')) return;
  const bar = track?.firstElementChild as HTMLElement | null | undefined;
  if (track && (!track.matches('div') || track.childElementCount !== 1 ||
    bar?.getAttribute(layoutAttribute) !== 'bar' || !bar.style.width)) return;
  return { row, labels, value: textOf(value), track, bar };
}

function chartNumber(value: string) {
  if (value.length > 32) return;
  const match = /^([€$£¥])?\s*((?:\d{1,3}(?:[,\s]\d{3})+|\d+)(?:\.\d+)?)\s*([%€$£¥])?$/.exec(value);
  if (!match || (match[1] && match[3])) return;
  const number = Number(match[2].replace(/[,\s]/g, ''));
  if (Number.isFinite(number)) return { number, unit: match[1] || match[3] || '' };
}

function inferredWidths(group: Element, values: string[]) {
  // Legacy clipboard HTML retained both columns of text while dropping the
  // decorative track. Require a heading and repeated, comparable values.
  const title = group.previousElementSibling;
  const emphasis = title?.querySelector('strong,b');
  if (values.length < 3 || !title || (!title.matches(blockHeadings) &&
    (!title.matches('p') || !emphasis || textOf(title) !== textOf(emphasis)))) return;
  const numbers = values.map(chartNumber);
  const first = numbers[0];
  if (!first || !numbers.every((value): value is NonNullable<typeof value> => !!value && value.unit===first.unit)) return;
  const peak = Math.max(...numbers.map(value=>value.number));
  const step = peak ? 10 ** (Math.floor(Math.log10(peak)) - 1) : 1;
  const bound = first.unit==='%' && peak<=100 ? 100 : Math.max(step, Math.ceil(peak * 1.05 / step) * step);
  return numbers.map(value => (value.number / bound * 100).toFixed(4) + '%');
}

function formatChart(group: Element, children: Element[]) {
  if (children.length > 32) return;
  const rows = children.map(chartRow);
  if (!rows.every((row): row is NonNullable<typeof row> => !!row)) return;
  const preserved = rows.every(row=>row.bar);
  const widths = !preserved && rows.every(row=>!row.track) ? inferredWidths(group,rows.map(row=>row.value)) : undefined;
  if (!preserved && !widths) return;
  markLayout(group,'chart');
  for (const [index,row] of rows.entries()) {
    markLayout(row.row,'chart-row');
    markLayout(row.labels,'chart-label');
    const track = row.track ?? group.ownerDocument.createElement('div');
    markLayout(track,'bar-track');
    if (!row.track && widths) {
      const bar = group.ownerDocument.createElement('div');
      markLayout(bar,'bar');
      bar.style.width = widths[index];
      track.append(bar);
      row.row.append(track);
    }
  }
  const following = group.nextElementSibling;
  const citation = following?.matches('p') ? following.nextElementSibling : following;
  if (citation?.matches('div') && citation.childElementCount===2 &&
    Array.from(citation.children).every(child=>child.matches('span')) &&
    /^\+\d{1,2}$/.test(textOf(citation.lastElementChild))) markLayout(citation,'citation');
}

/** Restore report blocks from clipboard structure without rewriting their text. */
export function formatPastedReports(root: ParentNode) {
  for (const group of root.querySelectorAll('['+pastedDocumentAttribute+'] div')) {
    const current = group.getAttribute(layoutAttribute);
    if (group.childElementCount < 2 || group.hasAttribute(sourceFlowAttribute) ||
      (current && current!=='grid') || group.closest('pre,code,table')) continue;
    const children = Array.from(group.children);
    if (restoreFlattenedConflictChart(group,children)) continue;
    if (children.length <= 6 && children.every(metricCard)) {
      markLayout(group,'grid');
      group.setAttribute(columnsAttribute,String(children.length));
      children.forEach(child=>markLayout(child,'metric'));
      const caption=group.nextElementSibling;
      if (caption?.matches('span')) markLayout(caption,'caption');
    } else if (children.length===2 && photoRow(children)) {
      markLayout(group,'photo-row');
    } else {
      formatChart(group,children);
    }
  }
}
