import {houseGenres, type HouseGenre} from './house-genres';

export const fonts = ['Georgia','Palatino Linotype','Times New Roman','Cambria','Arial','Trebuchet MS','EB Garamond','Source Serif 4','Cormorant Garamond','Source Sans 3','Tinos','Alegreya','IBM Plex Mono','Nunito','Forum','Oswald','Balsamiq Sans','Montserrat'] as const;
// Keep the intended serif/sans distinction on readers without Windows fonts.
export const fontStacks:Record<typeof fonts[number],string>={
  Georgia:'Georgia, "Times New Roman", serif',
  'Palatino Linotype':'"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
  'Times New Roman':'"Times New Roman", Times, serif',
  Cambria:'Cambria, Georgia, serif',
  Arial:'Arial, Helvetica, sans-serif',
  'Trebuchet MS':'"Trebuchet MS", Arial, sans-serif',
  'EB Garamond':'"EB Garamond", Garamond, Georgia, serif',
  'Source Serif 4':'"Source Serif 4", Georgia, serif',
  'Cormorant Garamond':'"Cormorant Garamond", Garamond, Georgia, serif',
  'Source Sans 3':'"Source Sans 3", Arial, Helvetica, sans-serif',
  Tinos:'Tinos, "Times New Roman", Times, serif',
  Alegreya:'Alegreya, Palatino, Georgia, serif',
  'IBM Plex Mono':'"IBM Plex Mono", "Courier New", monospace',
  Nunito:'Nunito, "Trebuchet MS", Arial, sans-serif',
  Forum:'Forum, "Times New Roman", serif',
  Oswald:'Oswald, "Arial Narrow", Arial, sans-serif',
  'Balsamiq Sans':'"Balsamiq Sans", "Comic Sans MS", Arial, sans-serif',
  Montserrat:'Montserrat, Arial, Helvetica, sans-serif'
};
export const trims = {
  '5 × 7 in':[127,177.8], '5 × 8 in':[127,203.2], '5.25 × 8 in':[133.35,203.2],
  '5.5 × 8.25 in':[139.7,209.55], '5.5 × 8.5 in':[139.7,215.9], '6 × 9 in':[152.4,228.6],
  '6.14 × 9.21 in':[156,234], '6.625 × 10.25 in':[168.275,260.35], '7 × 10 in':[177.8,254], '8.5 × 8.5 in':[215.9,215.9],
  A5:[148,210], A4:[210,297], 'US Letter':[215.9,279.4]
} as const;
export const alignments = ['left','center','right','justify'] as const;
export const maxBookBodySize = 32;
export const ornaments = ['None','Rule','Diamonds','Stars','Fleuron'] as const;
export const glyphs = {None:'',Rule:'―',Diamonds:'◇',Stars:'✧  ✧  ✧',Fleuron:'❦'};
export const blockNames = ['Quote','Subheading','Letter','Verse','Aside'] as const;
export const specialPages = ['Title page','Copyright','Dedication','Contents','About the author','Colophon'] as const;
export type BlockName=typeof blockNames[number];
export type SpecialPage=typeof specialPages[number];
type Alignment=typeof alignments[number];
type Ornament=typeof ornaments[number];
type BlockStyle={italic:boolean;size:number;align:Alignment;rule:boolean};

const numberingModes=['Arabic','Roman','None'] as const;
const chapterAlignments=['left','center','right'] as const;
const chapterWeights=['Regular','Bold'] as const;
const initials=['Normal','Drop cap','Raised cap'] as const;
const dimensionRanges={
  size:[8,maxBookBodySize], headingSize:[14,48], leading:[1,2.4], paragraphGap:[0,2], indent:[0,3],
  sink:[0,30], chapterGap:[.3,4], dividerGap:[.25,4], top:[8,40], bottom:[8,40], inner:[8,40], outer:[8,40],
} as const;
const flags=['hyphens','smallCaps','firstIndent','folios','running','recto'] as const;
const optionalFlags=['chapterItalic','artworkOnlyPages','pictureBookPages'] as const;
const frontMatter=['copyright','dedication','biography','colophon'] as const;
const inkFields=['ink','heading','accent'] as const;

export type BookStyle=Record<keyof typeof dimensionRanges,number> &
  Record<typeof flags[number],boolean> & Partial<Record<typeof optionalFlags[number],boolean>> &
  Record<typeof frontMatter[number] | typeof inkFields[number],string> & {
    sampleGenre?:HouseGenre;
    bodyFont:typeof fonts[number];
    headingFont:typeof fonts[number];
    align:Alignment;
    numbering:typeof numberingModes[number];
    chapterAlign:typeof chapterAlignments[number];
    chapterWeight?:typeof chapterWeights[number];
    ornament:Ornament;
    chapterImage?:string;
    initial:typeof initials[number];
    divider:Ornament;
    blocks:Record<BlockName,BlockStyle>;
    trim:keyof typeof trims;
    pages:SpecialPage[];
  };

const isRecord=(value:unknown):value is Record<string,unknown>=>!!value && typeof value==='object' && !Array.isArray(value);
const oneOf=(value:unknown,choices:readonly string[])=>typeof value==='string' && choices.includes(value);
const inRange=(value:unknown,min:number,max:number)=>typeof value==='number' && value>=min && value<=max;

function validBlock(value:unknown) {
  return isRecord(value) && typeof value.italic==='boolean' && typeof value.rule==='boolean' &&
    inRange(value.size,.7,2) && oneOf(value.align,alignments);
}

export function validBookStyle(value:unknown):value is BookStyle {
  if (!isRecord(value) || !isRecord(value.blocks)) return false;
  const {blocks,pages}=value;
  return (value.sampleGenre===undefined || oneOf(value.sampleGenre,houseGenres)) &&
    oneOf(value.bodyFont,fonts) && oneOf(value.headingFont,fonts) && oneOf(value.align,alignments) &&
    oneOf(value.numbering,numberingModes) && oneOf(value.chapterAlign,chapterAlignments) &&
    (value.chapterWeight===undefined || oneOf(value.chapterWeight,chapterWeights)) &&
    oneOf(value.ornament,ornaments) && oneOf(value.divider,ornaments) && oneOf(value.initial,initials) &&
    (value.chapterImage===undefined || typeof value.chapterImage==='string' && /^gallery:.+$/.test(value.chapterImage)) &&
    typeof value.trim==='string' && Object.hasOwn(trims,value.trim) &&
    Object.entries(dimensionRanges).every(([field,[min,max]])=>inRange(value[field],min,max)) &&
    flags.every(field=>typeof value[field]==='boolean') &&
    optionalFlags.every(field=>value[field]===undefined || typeof value[field]==='boolean') &&
    inkFields.every(field=>typeof value[field]==='string' && /^#[a-f0-9]{6}$/i.test(value[field])) &&
    frontMatter.every(field=>typeof value[field]==='string' && value[field].length<=10000) &&
    blockNames.every(name=>validBlock(blocks[name])) &&
    Array.isArray(pages) && pages.length<=specialPages.length && Array.from(pages).every(page=>oneOf(page,specialPages));
}
// Leave room for a chapter heading and caption on a page with an illustration or chart.
export function captionedArtHeight(s:BookStyle){
  return Math.floor((trims[s.trim][1]-s.top-s.bottom)*.78);
}
export const investingTableScale=10/11.5;
export const investingCaptionScale=9.5/11.5;
export const textbookTableScale=10.5/11.5;
export const textbookCaptionScale=10/11.5;
export const textbookMinorHeadingScale=12/14;
export function pictureBookArtHeight(s:BookStyle){
  return Math.floor((trims[s.trim][1]-s.top-s.bottom)*.68);
}
const basic={italic:false,size:1,align:'left' as const,rule:false};
export const baseStyle:BookStyle={
  bodyFont:'Georgia',headingFont:'Georgia',size:11,headingSize:24,leading:1.45,paragraphGap:0,indent:1.25,align:'justify',hyphens:true,
  numbering:'Roman',chapterAlign:'center',sink:9,ornament:'Rule',chapterGap:1.5,initial:'Normal',smallCaps:false,firstIndent:false,
  divider:'Diamonds',dividerGap:1.5,blocks:{Quote:{...basic,italic:true,rule:true},Subheading:{...basic,size:1.25},Letter:{...basic,italic:true},Verse:{...basic},Aside:{...basic,size:.9,rule:true}},
  trim:'6 × 9 in',top:19,bottom:22,inner:22,outer:16,folios:true,running:true,recto:false,ink:'#26231f',heading:'#28211c',accent:'#875f31',
  pages:['Title page','Contents'],copyright:'',dedication:'',biography:'',colophon:''
};
