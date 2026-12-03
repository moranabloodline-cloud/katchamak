import {baseStyle, type BookStyle} from './book-style';
import {houseGenres, type HouseGenre} from './house-genres';
import {DEFAULT_NOTE_ICON, type NoteNode, type Novel} from './types';
import {findNode} from './utils';

export const houseStyleCatalogVersion = 27;
export const previousHouseStyleNames = new Set(['Folio','Briar','Signal','Vesper','Quarto','Solstice']);

// Finished-book trim benchmarks (inches), not manuscript submission formats:
// https://www.ingramspark.com/blog/picking-a-popular-trim-size-for-your-book
// https://www.ingramspark.com/hubfs/downloads/Book-Design-Expanded-Guide.pdf
// Chapter treatments, type pairings and ornaments are Kachamak editorial choices.
const fiction: BookStyle = {
  ...baseStyle, size:11, leading:1.35, indent:1.2, numbering:'Arabic',
  ornament:'None', divider:'Stars', chapterGap:1.65, top:19, bottom:22, inner:23, outer:18,
  ink:'#211f1c', heading:'#292622', accent:'#544b40', pages:['Title page','Copyright','Contents']
};
const nonfiction: BookStyle = {
  ...fiction, bodyFont:'Cambria', headingFont:'Arial', headingSize:23, chapterAlign:'left',
  indent:0, paragraphGap:.45, align:'left', hyphens:false, sink:3, chapterGap:1.1,
  divider:'Rule', heading:'#24343b', accent:'#455b64'
};
const illustrated: BookStyle = {
  ...fiction, trim:'6.625 × 10.25 in', bodyFont:'Arial', headingFont:'Trebuchet MS',
  size:11, headingSize:20, leading:1.25, align:'left', indent:0, paragraphGap:.35,
  hyphens:false, numbering:'None', chapterAlign:'left', sink:0, chapterGap:.5,
  divider:'None', dividerGap:.5, running:false, folios:false, top:13, bottom:15, outer:13, inner:18
};

function preset(name:HouseGenre, family:BookStyle, settings:Partial<BookStyle>){
  return {name,style:{...family,...settings,sampleGenre:name}};
}

const legacyLiteraryFiction = preset('Literary Fiction', fiction, {
  trim:'6 × 9 in', bodyFont:'Palatino Linotype', headingFont:'Palatino Linotype',
  size:11.5, leading:1.4, headingSize:23, numbering:'Roman', sink:12, divider:'Diamonds'
});
// 6 × 9 in trade paperback without bleed. KDP's largest paperback gutter
// minimum is 0.875 in (22.225 mm). IngramSpark recommends at least 0.5 in on every side.
const paperbackFiction: BookStyle = {
  ...fiction,
  trim:'6 × 9 in', bodyFont:'EB Garamond', headingFont:'EB Garamond',
  size:12, leading:1.35, headingSize:24, indent:1.2, paragraphGap:0, align:'justify', hyphens:true,
  numbering:'Roman', chapterAlign:'center', sink:12, chapterGap:1.5, ornament:'None',
  initial:'Normal', firstIndent:false, smallCaps:false,
  divider:'Diamonds', dividerGap:1.25,
  blocks:{
    Quote:{italic:false,size:1,align:'left',rule:false},
    Subheading:{italic:false,size:1.2,align:'left',rule:false},
    Letter:{italic:true,size:1,align:'left',rule:false},
    Verse:{italic:false,size:1,align:'left',rule:false},
    Aside:{italic:true,size:1,align:'left',rule:false},
  },
  inner:23, outer:18, top:19, bottom:22, folios:true, running:false, recto:true,
  ink:'#000000', heading:'#000000', accent:'#000000',
  pages:['Title page','Copyright'],
};
// Garamond body: Giovanni's Room and Their Eyes Were Watching God (The Folio Society).
const literaryFiction = preset('Literary Fiction', paperbackFiction, {});

const legacyFantasy = preset('Fantasy', fiction, {
  trim:'5.5 × 8.5 in', bodyFont:'Palatino Linotype', headingFont:'Georgia',
  size:11, leading:1.4, headingSize:26, numbering:'Roman', sink:12, ornament:'Fleuron',
  divider:'Diamonds', initial:'Drop cap', recto:true, heading:'#2e392d', accent:'#495941'
});
// 6 × 9 in is a common trade trim for adult fantasy.
// https://www.ingramspark.com/blog/writing-fantasy-a-step-by-step-guide-to-creating-and-publishing-your-book
const previousFantasy = preset('Fantasy', paperbackFiction, {
  size:11.5, headingSize:26, indent:1.25, chapterGap:1.75, ornament:'Fleuron', initial:'Drop cap',
  inner:24, outer:19,
  blocks:{...paperbackFiction.blocks,Quote:{italic:true,size:1,align:'left',rule:false}},
});
// The Hobbit and The Lord of the Rings pair Fournier with a display face.
// Source Serif 4 is Adobe's open Fournier interpretation; Cormorant supplies the display face.
const fantasy = preset('Fantasy', previousFantasy.style, {
  bodyFont:'Source Serif 4', headingFont:'Cormorant Garamond',
});

const legacyScienceFiction = preset('Science Fiction', fiction, {
  trim:'5.5 × 8.5 in', bodyFont:'Cambria', headingFont:'Arial', headingSize:25,
  chapterAlign:'left', ornament:'Rule', divider:'Rule', sink:5, accent:'#405967'
});
const previousScienceFiction = preset('Science Fiction', paperbackFiction, {
  trim:'5.5 × 8.5 in', size:11.5, indent:1.25,
  numbering:'Arabic', chapterAlign:'left', sink:5, divider:'Rule', recto:false,
  top:18, outer:17,
  // The folio is centered in the bottom margin. Leave half an inch of trim clearance.
  bottom:30,
});
// The Culture editions pair Garamond with Scene; Dune also uses a sans for display.
const scienceFiction = preset('Science Fiction', previousScienceFiction.style, {
  headingFont:'Source Sans 3',
});

const legacyMystery = preset('Mystery', fiction, {
  trim:'5.25 × 8 in', bodyFont:'Georgia', headingFont:'Cambria',
  headingSize:22, sink:6, divider:'Diamonds', indent:1, outer:15,
});
// Horowitz's Penguin paperbacks use Fournier for the body and chapter headings.
const mystery = preset('Mystery', paperbackFiction, {
  trim:'5.25 × 8 in', bodyFont:'Source Serif 4', headingFont:'Source Serif 4',
  size:11.5, leading:1.32, headingSize:23, indent:1.1,
  numbering:'Arabic', chapterAlign:'center', sink:9, recto:false,
  top:18, bottom:30, inner:23, outer:16,
});

const legacyThriller = preset('Thriller', fiction, {
  trim:'5.25 × 8 in', bodyFont:'Cambria', headingFont:'Arial', headingSize:25,
  chapterAlign:'left', sink:3, chapterGap:1, leading:1.3, indent:1, outer:15,
});
// Jewell's Penguin paperbacks use Times New Roman with Univers for display.
const thriller = preset('Thriller', paperbackFiction, {
  trim:'5.25 × 8 in', bodyFont:'Tinos', headingFont:'Source Sans 3',
  size:11.5, leading:1.32, headingSize:22, indent:1,
  numbering:'Arabic', chapterAlign:'left', sink:5, chapterGap:1.1, recto:false,
  divider:'Rule', dividerGap:1,
  top:18, bottom:30, inner:23, outer:16,
});

const legacySuspense = preset('Suspense', fiction, {
  trim:'5.25 × 8 in', bodyFont:'Georgia', headingFont:'Trebuchet MS',
  headingSize:21, leading:1.4, sink:10, chapterGap:2, divider:'Rule', outer:16,
});
// Lapena's paperbacks use Sabon for both text and centered chapter headings.
// EB Garamond carries the same Garamond tradition in an embeddable typeface.
const suspense = preset('Suspense', paperbackFiction, {
  trim:'5.25 × 8 in', size:12, leading:1.3, headingSize:22, indent:1.1,
  numbering:'Arabic', sink:15, chapterGap:1.9, smallCaps:true, recto:false,
  divider:'None', dividerGap:1.1,
  top:18, bottom:30, inner:23, outer:16,
});

const legacyHorror = preset('Horror', fiction, {
  trim:'5.5 × 8.5 in', headingFont:'Times New Roman', headingSize:28, numbering:'Roman',
  sink:15, chapterGap:2.25, divider:'None', dividerGap:1.8, heading:'#281f20', accent:'#544245',
});
// Pet Sematary pairs a reading serif with typewriter-style chapter headings.
// The Penguin Modern Classics Castle opens chapters with left-aligned Roman numerals.
const horror = preset('Horror', paperbackFiction, {
  trim:'5.5 × 8.5 in', bodyFont:'Alegreya', headingFont:'IBM Plex Mono',
  size:11.5, leading:1.36, headingSize:21, indent:1.2,
  chapterAlign:'left', sink:12, chapterGap:2, recto:false,
  divider:'None', dividerGap:1.25, bottom:30,
});

const legacyRomance = preset('Romance', fiction, {
  trim:'5 × 8 in', bodyFont:'Palatino Linotype', size:11, leading:1.4,
  headingSize:23, ornament:'Fleuron', divider:'Fleuron', sink:8, outer:15, accent:'#70505b',
});
// Fortune's paperback interiors pair Garamond with Beloved Sans for display.
// Henry's interiors also use rounded display faces and small ornamental breaks.
const romance = preset('Romance', paperbackFiction, {
  trim:'5 × 8 in', headingFont:'Nunito',
  size:11.5, leading:1.36, headingSize:21, indent:1.1,
  numbering:'Arabic', sink:10, chapterGap:1.8, recto:false,
  ornament:'Fleuron', initial:'Drop cap', divider:'Fleuron', dividerGap:1.15,
  outer:16, bottom:30,
});

const legacyAdventure = preset('Adventure', fiction, {
  trim:'5.5 × 8.5 in', headingFont:'Trebuchet MS', headingSize:25,
  chapterAlign:'left', chapterGap:1.15, sink:5, ornament:'Rule', divider:'Diamonds',
});
// Cussler's UK paperbacks use Garamond and centered Roman chapter numbers.
// The US Corsican Shadow distinguishes display type and opens with a small rule.
const adventure = preset('Adventure', paperbackFiction, {
  trim:'5.5 × 8.5 in', headingFont:'Cormorant Garamond',
  leading:1.33, headingSize:23, indent:1.15,
  sink:8, chapterGap:1.65, ornament:'Rule', dividerGap:1,
  recto:false, bottom:30,
});

const legacyHistoricalFiction = preset('Historical Fiction', fiction, {
  trim:'6 × 9 in', bodyFont:'Palatino Linotype', headingFont:'Times New Roman',
  size:11.5, leading:1.4, headingSize:25, numbering:'Roman', ornament:'Fleuron',
  smallCaps:true, recto:true, sink:11, inner:25, outer:20,
});
// Imperium uses Adobe Garamond. The Folio Pompeii pairs Garamond Premier with Trajan;
// Forum brings inscriptional letterforms to the chapter headings.
const historicalFiction = preset('Historical Fiction', paperbackFiction, {
  headingFont:'Forum', leading:1.33,
  sink:11, chapterGap:1.75, smallCaps:true,
  inner:25, outer:20, bottom:30,
});

const legacyShortStories = preset('Short Stories', fiction, {
  trim:'5.5 × 8.5 in', headingSize:22, numbering:'None', sink:8,
  divider:'Diamonds', chapterGap:1.8,
});
// Burning Angel pairs Fournier with Tungsten Narrow. First Person Singular
// uses Tungsten Condensed for the story titles. Oswald serves that display role.
const shortStories = preset('Short Stories', paperbackFiction, {
  trim:'5.5 × 8.5 in', bodyFont:'Source Serif 4', headingFont:'Oswald',
  size:11.5, leading:1.36, headingSize:22,
  numbering:'None', sink:8, chapterGap:1.8, recto:false, bottom:30,
  pages:['Title page','Copyright','Contents'],
});

const legacyPoetry = preset('Poetry', fiction, {
  trim:'5.5 × 8.5 in', bodyFont:'Palatino Linotype', headingFont:'Palatino Linotype',
  size:12, leading:1.4, indent:0, align:'left', hyphens:false, headingSize:18,
  chapterAlign:'left', numbering:'None', sink:5, chapterGap:2, running:false, divider:'None',
  top:23, bottom:24, inner:22, outer:17,
  blocks:{...fiction.blocks,Verse:{italic:false,size:1,align:'left',rule:false}},
});
// Oliver's Selected Poems uses Dante Roman and Italic with a full blank line between stanzas.
// What the Wolf Heard uses Adobe Garamond Pro with the same stanza spacing.
const poetry = preset('Poetry', paperbackFiction, {
  trim:'5.5 × 8.5 in', size:11.5, leading:1.32, headingSize:17,
  indent:0, align:'left', hyphens:false, numbering:'None', chapterItalic:true,
  chapterAlign:'left', sink:4, chapterGap:1.8, divider:'None', dividerGap:.5,
  top:22, bottom:30, outer:17, recto:false,
  pages:['Title page','Copyright','Contents'],
});

const legacyComics = preset('Comics', illustrated, {
  headingFont:'Arial', headingSize:18, size:10.5, chapterGap:.45, pages:['Title page','Copyright'],
});
// American comic trim as specified by PrintNinja. Dialogue and captions share
// one size while the display face gives issue and story titles their hierarchy.
const comics = preset('Comics', illustrated, {
  bodyFont:'Balsamiq Sans', headingFont:'Oswald', size:8.5, leading:1.2, headingSize:26,
  chapterGap:1, artworkOnlyPages:true, inner:16, bottom:13,
  ink:'#000000', heading:'#000000', accent:'#000000', pages:['Title page','Copyright'],
});

const legacyGraphicNovels = preset('Graphic Novels', illustrated, {
  bodyFont:'Cambria', headingFont:'Arial', size:11.5, leading:1.35, headingSize:24,
  folios:true, chapterGap:.85, bottom:18, inner:20, outer:15,
});
// The Drawing Lesson and The Black Panther Party use a 7 × 10 in trade trim.
// Handwritten dialogue and italic narration share a size; headings use a separate face.
const graphicNovels = preset('Graphic Novels', illustrated, {
  trim:'7 × 10 in', bodyFont:'Balsamiq Sans', headingFont:'Source Sans 3',
  size:9.5, leading:1.25, headingSize:27, chapterGap:1.2,
  artworkOnlyPages:true, folios:true, top:16, bottom:30, inner:23, outer:16,
  ink:'#000000', heading:'#000000', accent:'#000000',
});

const legacyChildrensBooks = preset("Children's Books", illustrated, {
  trim:'8.5 × 8.5 in', bodyFont:'Trebuchet MS', headingFont:'Georgia', size:16,
  leading:1.45, headingSize:28, chapterAlign:'center', paragraphGap:.65, chapterGap:.75,
  top:18, bottom:20, inner:22, outer:18, pages:['Title page','Copyright'],
});
// K Is for Kindness and Not Pop-Pop use the square trim. Book Dash's
// A House for Mouse and Little Goat leave room for short, large-type passages.
const childrensBooks = preset("Children's Books", illustrated, {
  trim:'8.5 × 8.5 in', bodyFont:'Nunito', headingFont:'Balsamiq Sans',
  size:24, leading:1.25, headingSize:42, chapterAlign:'center', chapterGap:.8, paragraphGap:.45,
  pictureBookPages:true, top:16, bottom:16, inner:18, outer:16,
  ink:'#000000', heading:'#000000', accent:'#000000', pages:['Title page','Copyright'],
});

const legacyYoungAdult = preset('Young Adult', fiction, {
  trim:'5 × 7 in', size:11.5, leading:1.4, headingFont:'Trebuchet MS',
  headingSize:21, indent:1, sink:5, top:15, bottom:18, inner:20, outer:14,
});
// The US YA trade trim and the serif/sans pairing seen in McManus's interiors.
// Montserrat is the open geometric sans used for the preset's chapter headings.
const youngAdult = preset('Young Adult', paperbackFiction, {
  trim:'5.5 × 8.25 in', headingFont:'Montserrat', size:11.5, leading:1.32, headingSize:16,
  chapterAlign:'left', numbering:'None', sink:10, divider:'Stars', dividerGap:1,
  outer:16, top:18, bottom:30, recto:false,
});

const legacyBiography = preset('Biography', nonfiction, {
  trim:'6 × 9 in', bodyFont:'Cambria', headingFont:'Georgia', size:11.5,
  leading:1.4, indent:1.2, align:'justify', paragraphGap:0, hyphens:true,
  chapterAlign:'center', sink:8, recto:true, ornament:'Rule',
});
// The Roberts and Bostridge interiors use one old-style serif family
// for prose and upright chapter titles. EB Garamond fills both roles.
const biography = preset('Biography', paperbackFiction, {
  size:11, leading:1.32, headingSize:18, chapterWeight:'Regular',
  numbering:'Arabic', sink:7, chapterGap:1.85, divider:'Rule', dividerGap:1.1,
  inner:24, outer:19, top:29, bottom:30, running:true, recto:false,
  blocks:{...paperbackFiction.blocks,Quote:{italic:true,size:.9,align:'left',rule:false}},
  pages:['Title page','Copyright','Contents'],
});

const legacyMemoir = preset('Memoir', fiction, {
  trim:'5.25 × 8 in', bodyFont:'Palatino Linotype', headingFont:'Georgia', size:11,
  leading:1.4, headingSize:22, numbering:'None', sink:8, divider:'Fleuron', outer:15,
});
// The Salt Path and Everything I Know About Love use regular, centered serif
// titles. Source Serif 4 serves the prose and EB Garamond the chapter titles.
const memoir = preset('Memoir', paperbackFiction, {
  trim:'5.25 × 8 in', bodyFont:'Source Serif 4', size:11.5, leading:1.32,
  headingSize:19, chapterWeight:'Regular', numbering:'None', sink:8, chapterGap:1.65,
  divider:'None', dividerGap:.9, outer:17, top:18, bottom:30, recto:false,
  pages:['Title page','Copyright','Contents'],
});

const legacySelfHelp = preset('Self-Help', nonfiction, {
  trim:'5.25 × 8 in', bodyFont:'Georgia', size:11, leading:1.4, paragraphGap:.55,
  headingFont:'Trebuchet MS', headingSize:22, outer:15,
  blocks:{...nonfiction.blocks,Aside:{italic:false,size:1,align:'left',rule:true}},
});
// The Garamond prose and strong sans-serif hierarchy in Clear Thinking,
// on the 5.5 × 8.25 in US trade trim used by The Healthy Mind Toolkit.
const selfHelp = preset('Self-Help', paperbackFiction, {
  trim:'5.5 × 8.25 in', headingFont:'Source Sans 3', size:12, leading:1.3,
  headingSize:21, chapterWeight:'Bold', numbering:'Arabic', indent:1,
  sink:9, chapterGap:1.75, divider:'None', dividerGap:1, recto:false,
  inner:23, outer:18, top:20, bottom:25, running:true,
  blocks:{
    ...paperbackFiction.blocks,
    Quote:{italic:true,size:1,align:'left',rule:false},
    Subheading:{italic:false,size:1.25,align:'left',rule:false},
    Aside:{italic:false,size:1,align:'left',rule:true},
  },
  pages:['Title page','Copyright','Contents'],
});

const legacyBusiness = preset('Business', nonfiction, {
  trim:'5.5 × 8.25 in', size:11, leading:1.35, headingSize:22, ornament:'Rule',
  outer:16, blocks:{...nonfiction.blocks,Subheading:{italic:false,size:1.2,align:'left',rule:false}},
});
// The wide, bold headings and serif text in How to Be Strategic, on the
// 6 × 9 in trade trim used by Open Strategy and Under the Hood.
const business = preset('Business', paperbackFiction, {
  bodyFont:'Source Serif 4', headingFont:'Montserrat', size:12, leading:1.25,
  headingSize:23, chapterWeight:'Bold', numbering:'Arabic', indent:1,
  sink:5, chapterGap:2, divider:'Rule', dividerGap:1, recto:false,
  inner:24, outer:20, top:21, bottom:27, running:true,
  blocks:{
    ...paperbackFiction.blocks,
    Quote:{italic:true,size:1,align:'left',rule:false},
    Subheading:{italic:false,size:1,align:'left',rule:false},
    Aside:{italic:false,size:1,align:'left',rule:true},
  },
  pages:['Title page','Copyright','Contents'],
});

const legacyInvesting = preset('Investing', nonfiction, {
  trim:'6 × 9 in', size:11, leading:1.35, headingSize:22, top:19, inner:23, outer:18,
  blocks:{...nonfiction.blocks,Aside:{italic:false,size:.95,align:'left',rule:true}},
  heading:'#27392f', accent:'#4a6154',
});
// The 6 × 9 in Wiley editions use serif prose and restrained data exhibits.
// Oswald gives headings a compact silhouette like Lichtenfeld's Trade Gothic.
const investing = preset('Investing', paperbackFiction, {
  bodyFont:'Tinos', headingFont:'Oswald', size:11.5, leading:1.3,
  headingSize:22, chapterWeight:'Bold', chapterAlign:'left', numbering:'Arabic', indent:1,
  sink:4, chapterGap:1.6, divider:'Rule', dividerGap:1, recto:false,
  inner:23, outer:18, top:21, bottom:26, running:true,
  blocks:{
    ...paperbackFiction.blocks,
    Quote:{italic:true,size:1,align:'left',rule:false},
    Subheading:{italic:false,size:1.2,align:'left',rule:false},
    Aside:{italic:false,size:.95,align:'left',rule:true},
  },
  pages:['Title page','Copyright','Contents'],
});

const legacyAcademic = preset('Academic', nonfiction, {
  trim:'7 × 10 in', bodyFont:'Times New Roman', headingFont:'Cambria',
  size:10, leading:1.2, headingSize:20, paragraphGap:0, indent:1, align:'justify',
  hyphens:true, top:23, bottom:25, inner:30, outer:26, sink:2, running:true,
  blocks:{...nonfiction.blocks,Quote:{italic:false,size:.95,align:'left',rule:false}},
  heading:'#252525', accent:'#393939',
});
// Royal octavo from Open Book Publishers with the Garamond text family used
// in Cambridge's Bibliographical Analysis. Scale long quotations below prose.
const academic = preset('Academic', paperbackFiction, {
  trim:'6.14 × 9.21 in', size:11, leading:1.3, headingSize:22, chapterWeight:'Regular',
  chapterAlign:'left', numbering:'Arabic', indent:1.1, sink:4, chapterGap:1.6,
  divider:'None', dividerGap:.9, inner:25, outer:20, top:25, bottom:24, running:true, recto:false,
  blocks:{
    ...paperbackFiction.blocks,
    Quote:{italic:false,size:10/11,align:'left',rule:false},
    Subheading:{italic:false,size:1.2,align:'left',rule:false},
  },
  pages:['Title page','Copyright','Contents'],
});

// The Cambridge mechanics and OpenStax sociology interiors pair serif text
// with a sans-serif hierarchy. The wider trim leaves room for lesson exhibits.
const textbook = preset('Textbook', nonfiction, {
  trim:'7 × 10 in', bodyFont:'Tinos', headingFont:'Source Sans 3', size:11.5, leading:1.3,
  headingSize:28, chapterWeight:'Bold', paragraphGap:.48, sink:2, chapterGap:1.5,
  top:20, bottom:22, inner:24, outer:18, running:true,
  ink:'#1b1b1b', heading:'#202020', accent:'#444444',
  blocks:{
    ...nonfiction.blocks,
    Quote:{italic:false,size:10.5/11.5,align:'left',rule:false},
    Subheading:{italic:false,size:14/11.5,align:'left',rule:false},
    Aside:{italic:false,size:1,align:'left',rule:true},
  },
});

export const houseStyles = [
  literaryFiction,
  fantasy,
  scienceFiction,
  mystery,
  thriller,
  suspense,
  horror,
  romance,
  adventure,
  historicalFiction,
  shortStories,
  // https://www.ingramspark.com/blog/what-to-consider-when-publishing-poetry
  poetry,
  comics,
  graphicNovels,
  childrensBooks,
  youngAdult,
  biography,
  memoir,
  selfHelp,
  business,
  investing,
  academic,
  textbook,
];

function settingsKey(style:BookStyle){
  // Backups can serialize object keys in a different order. Array order is significant.
  return JSON.stringify(style,(key,value)=>{
    if(key==='sampleGenre')return undefined;
    if(value&&typeof value==='object'&&!Array.isArray(value))return Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)));
    return value;
  });
}
const revisions = [
  {version:4, previous:legacyLiteraryFiction, replacement:literaryFiction},
  {version:5, previous:legacyFantasy, replacement:fantasy},
  {version:6, previous:legacyScienceFiction, replacement:scienceFiction},
  {version:7, previous:previousFantasy, replacement:fantasy},
  {version:7, previous:previousScienceFiction, replacement:scienceFiction},
  {version:8, previous:legacyMystery, replacement:mystery},
  {version:9, previous:legacyThriller, replacement:thriller},
  {version:10, previous:legacySuspense, replacement:suspense},
  {version:11, previous:legacyHorror, replacement:horror},
  {version:12, previous:legacyRomance, replacement:romance},
  {version:13, previous:legacyAdventure, replacement:adventure},
  {version:14, previous:legacyHistoricalFiction, replacement:historicalFiction},
  {version:15, previous:legacyShortStories, replacement:shortStories},
  {version:16, previous:legacyPoetry, replacement:poetry},
  {version:17, previous:legacyComics, replacement:comics},
  {version:18, previous:legacyGraphicNovels, replacement:graphicNovels},
  {version:19, previous:legacyChildrensBooks, replacement:childrensBooks},
  {version:20, previous:legacyYoungAdult, replacement:youngAdult},
  {version:21, previous:legacyBiography, replacement:biography},
  {version:22, previous:legacyMemoir, replacement:memoir},
  {version:23, previous:legacySelfHelp, replacement:selfHelp},
  {version:24, previous:legacyBusiness, replacement:business},
  {version:25, previous:legacyInvesting, replacement:investing},
  {version:26, previous:legacyAcademic, replacement:academic},
].map(({version,previous,replacement})=>({version,originalKey:settingsKey(previous.style),...replacement}));
const originalGenres=new Map([...houseStyles.map(p=>[settingsKey(p.style),p.name] as const),
  ...revisions.map(p=>[p.originalKey,p.name] as const)]);

function hasTextbookStyle(nodes:NoteNode[],id:string):boolean{
  return nodes.some(node=>node.id===id||(node.bookStyle&&(node.title===textbook.name||
    node.bookStyle.sampleGenre===textbook.name))||hasTextbookStyle(node.children,id));
}

export function refreshHouseStyles(book:Novel): Novel {
  const version=book.publishStyleCatalogVersion??0;
  if(version<2)return book;
  const original=book.sections.publish??[];
  const nodes=version===2?attachGenreSamples(original):original;
  const library=book.publishStyleLibraryId?findNode(nodes,book.publishStyleLibraryId):identifyLegacyLibrary(nodes);
  if(!library||library.kind!=='folder')return book;
  const publishStyleLibraryId=library.id;
  if(version>=houseStyleCatalogVersion){
    return book.publishStyleLibraryId===publishStyleLibraryId?book:{...book,publishStyleLibraryId};
  }
  const replacements=new Map<NoteNode,BookStyle>();
  if(library){
    for(const revision of revisions){
      if(version>=revision.version)continue;
      const matches=library.children.filter(node=>node.title===revision.name && node.bookStyle &&
        (!node.bookStyle.sampleGenre || node.bookStyle.sampleGenre===revision.name) &&
        settingsKey(node.bookStyle)===revision.originalKey);
      if(matches.length===1)replacements.set(matches[0],revision.style);
    }
  }
  let publish=nodes;
  if(library){
    let children=library.children;
    if(replacements.size)children=children.map(child=>{
      const style=replacements.get(child);
      return style?{...child,bookStyle:structuredClone(style)}:child;
    });
    // A stable ID makes the same catalog upgrade converge across devices.
    const id=library.id+'-house-textbook';
    if(!hasTextbookStyle(nodes,id)&&!hasTextbookStyle(book.trash.filter(item=>item.section==='publish').map(item=>item.node),id)){
      const now=library.createdAt;
      children=[...children,{id,title:textbook.name,kind:'doc',icon:DEFAULT_NOTE_ICON,createdAt:now,updatedAt:now,
        synopsis:'',notes:'',content:'',status:'',label:'',children:[],bookStyle:structuredClone(textbook.style)}];
    }
    if(children!==library.children)publish=replaceLibrary(nodes,library,{...library,children});
  }
  const trash=version===2?book.trash.map(item=>item.section==='publish'?{...item,node:attachGenreSamples([item.node])[0]}:item):book.trash;
  return {...book,sections:{...book.sections,publish},trash,publishStyleLibraryId,publishStyleCatalogVersion:houseStyleCatalogVersion};
}

function identifyLegacyLibrary(roots:NoteNode[]):NoteNode|undefined{
  const named:NoteNode[]=[],stable:NoteNode[]=[];
  const matching:{node:NoteNode;count:number}[]=[];
  function visit(nodes:NoteNode[]){
    for(const node of nodes){
      if(node.kind==='folder'){
        if(node.children.some(child=>child.id===node.id+'-house-textbook'))stable.push(node);
        const genres=new Set(node.children.flatMap(child=>{
          if(!child.bookStyle)return [];
          const genre=child.bookStyle.sampleGenre??originalGenres.get(settingsKey(child.bookStyle));
          return genre?[genre]:[];
        }));
        if(node.title==='House styles'&&genres.size)named.push(node);
        if(genres.size>=2)matching.push({node,count:genres.size});
      }
      if(node.children.length)visit(node.children);
    }
  }
  visit(roots);
  if(stable.length===1)return stable[0];
  if(named.length===1)return named[0];
  matching.sort((a,b)=>b.count-a.count);
  if(matching[0]&&matching[0].count>(matching[1]?.count??0))return matching[0].node;
}

function replaceLibrary(nodes:NoteNode[],original:NoteNode,replacement:NoteNode):NoteNode[]{
  let changed=false;
  const next=nodes.map(node=>{
    if(node===original){changed=true;return replacement;}
    if(!node.children.length)return node;
    const children=replaceLibrary(node.children,original,replacement);
    if(children===node.children)return node;
    changed=true;return {...node,children};
  });
  return changed?next:nodes;
}

export function withGenreSample(style:BookStyle,title:string):BookStyle{
  if(style.sampleGenre)return style;
  const genre=houseGenres.find(name=>name===title)??originalGenres.get(settingsKey(style));
  return genre?{...style,sampleGenre:genre}:style;
}

export function attachGenreSamples(nodes:NoteNode[]):NoteNode[]{
  return nodes.map(node=>{
    const children=node.children.length?attachGenreSamples(node.children):node.children;
    const bookStyle=node.bookStyle&&withGenreSample(node.bookStyle,node.title);
    return children===node.children&&bookStyle===node.bookStyle?node:{...node,children,bookStyle};
  });
}
