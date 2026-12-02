import type {BookStyle} from './book-style';

// Full OFL originals from github.com/google/fonts. A single file per face
// keeps glyph IDs consistent when the print renderer subsets mixed scripts.
const bundledFonts: Partial<Record<BookStyle['bodyFont'], {prefix:string; variableWeights?:string; uprightOnly?:boolean}>> = {
  'EB Garamond': {prefix:'eb-garamond',variableWeights:'400 800'},
  'Source Serif 4': {prefix:'source-serif-4',variableWeights:'200 900'},
  'Cormorant Garamond': {prefix:'cormorant-garamond',variableWeights:'300 700'},
  'Source Sans 3': {prefix:'source-sans-3',variableWeights:'200 900'},
  Tinos: {prefix:'tinos'},
  Alegreya: {prefix:'alegreya',variableWeights:'400 900'},
  'IBM Plex Mono': {prefix:'ibm-plex-mono'},
  Nunito: {prefix:'nunito',variableWeights:'200 1000'},
  Forum: {prefix:'forum',uprightOnly:true},
  Oswald: {prefix:'oswald',variableWeights:'200 700',uprightOnly:true},
  'Balsamiq Sans': {prefix:'balsamiq-sans'},
  Montserrat: {prefix:'montserrat',variableWeights:'100 900'},
};
export const bookFontMediaType = 'font/ttf';

export function bookFontAssets(style: BookStyle) {
  const faces: {family: string; fontStyle: string; weights: string; file: string}[] = [];
  const licenses: string[] = [];
  for (const family of new Set([style.bodyFont,style.headingFont])) {
    const font=bundledFonts[family];
    if (!font) continue;
    const {prefix,variableWeights}=font;
    const weights=variableWeights??'400';
    licenses.push(prefix+'-LICENSE.txt');
    faces.push({family,fontStyle:'normal',weights,file:prefix+'-book-roman.ttf'});
    if (font.uprightOnly) continue;
    faces.push({family,fontStyle:'italic',weights,file:prefix+'-book-italic.ttf'});
    if (!variableWeights) {
      faces.push(
        {family,fontStyle:'normal',weights:'700',file:prefix+'-book-bold.ttf'},
        {family,fontStyle:'italic',weights:'700',file:prefix+'-book-bold-italic.ttf'},
      );
    }
  }
  return {faces,licenses};
}

export function bookFontCss(style: BookStyle, url = (file: string) => '/fonts/'+file) {
  return bookFontAssets(style).faces.map(({family,fontStyle,weights,file})=>
    '@font-face{font-family:"'+family+'";font-style:'+fontStyle+
    ';font-weight:'+weights+';font-display:swap;src:url("'+url(file)+'") format("truetype")}').join('\n');
}
