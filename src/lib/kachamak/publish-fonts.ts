import type {BookStyle} from './book-style';

// Original full faces from https://github.com/google/fonts/tree/main/ofl/ebgaramond.
// A single face per style keeps glyph IDs consistent in mixed-script PDF subsets.
const faces = [
  {fontStyle:'normal',file:'eb-garamond-book-roman.ttf'},
  {fontStyle:'italic',file:'eb-garamond-book-italic.ttf'},
];
export const bookFontLicense = 'eb-garamond-LICENSE.txt';
export const bookFontMediaType = 'font/ttf';

export function bookFontFiles(style: BookStyle) {
  return style.bodyFont==='EB Garamond' || style.headingFont==='EB Garamond' ? faces.map(face=>face.file) : [];
}

export function bookFontCss(style: BookStyle, url = (file: string) => '/fonts/'+file) {
  if (!bookFontFiles(style).length) return '';
  return faces.map(({file,fontStyle})=>'@font-face{font-family:"EB Garamond";font-style:'+fontStyle+
    ';font-weight:400 800;font-display:swap;src:url("'+url(file)+'") format("truetype")}').join('\n');
}
