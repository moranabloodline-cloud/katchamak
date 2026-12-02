import type {BookStyle} from './book-style';

// Full OFL originals from github.com/google/fonts. A single file per face
// keeps glyph IDs consistent when the print renderer subsets mixed scripts.
const bundledFonts: Partial<Record<BookStyle['bodyFont'], {prefix:string; weights:string}>> = {
  'EB Garamond': {prefix:'eb-garamond',weights:'400 800'},
  'Source Serif 4': {prefix:'source-serif-4',weights:'200 900'},
  'Cormorant Garamond': {prefix:'cormorant-garamond',weights:'300 700'},
  'Source Sans 3': {prefix:'source-sans-3',weights:'200 900'},
};
export const bookFontMediaType = 'font/ttf';

export function bookFontAssets(style: BookStyle) {
  const faces: {family: string; fontStyle: string; weights: string; file: string}[] = [];
  const licenses: string[] = [];
  for (const family of new Set([style.bodyFont,style.headingFont])) {
    const font=bundledFonts[family];
    if (!font) continue;
    const {prefix,weights}=font;
    licenses.push(prefix+'-LICENSE.txt');
    faces.push(
      {family,fontStyle:'normal',weights,file:prefix+'-book-roman.ttf'},
      {family,fontStyle:'italic',weights,file:prefix+'-book-italic.ttf'},
    );
  }
  return {faces,licenses};
}

export function bookFontCss(style: BookStyle, url = (file: string) => '/fonts/'+file) {
  return bookFontAssets(style).faces.map(({family,fontStyle,weights,file})=>
    '@font-face{font-family:"'+family+'";font-style:'+fontStyle+
    ';font-weight:'+weights+';font-display:swap;src:url("'+url(file)+'") format("truetype")}').join('\n');
}
