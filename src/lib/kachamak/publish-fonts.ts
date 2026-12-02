import type {BookStyle} from './book-style';

const ranges = {
  latin: 'U+0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext': 'U+100-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+304,U+308,U+329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
  cyrillic: 'U+301,U+400-45F,U+490-491,U+4B0-4B1,U+2116',
  'cyrillic-ext': 'U+460-52F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F',
};
const faces = (['normal','italic'] as const).flatMap(fontStyle =>
  Object.entries(ranges).map(([subset,range])=>({fontStyle,range,file:'eb-garamond-'+subset+'-wght-'+fontStyle+'.woff2'})));
export const bookFontLicense = 'eb-garamond-LICENSE.txt';

export function bookFontFiles(style: BookStyle) {
  return style.bodyFont==='EB Garamond' || style.headingFont==='EB Garamond' ? faces.map(face=>face.file) : [];
}

export function bookFontCss(style: BookStyle, url = (file: string) => '/fonts/'+file) {
  if (!bookFontFiles(style).length) return '';
  return faces.map(({file,fontStyle,range})=>'@font-face{font-family:"EB Garamond";font-style:'+fontStyle+
    ';font-weight:400 800;font-display:swap;src:url("'+url(file)+'") format("woff2");unicode-range:'+range+'}').join('\n');
}
