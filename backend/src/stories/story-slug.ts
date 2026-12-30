import Sanscript from '@indic-transliteration/sanscript';
import { slugify } from 'transliteration';

// Convert each Malayalam word separately so English text in mixed titles
// keeps its spelling. Sanscript handles conjuncts, vowels and legacy chillus.
function manglish(word: string): string {
  const roman = Sanscript.t(word, 'malayalam', 'iast');
  // Final chandrakkala often represents a short 'u' (പാമ്പ് → paambu).
  const ending = /[കചഞടതപമണവറ]്$/u.test(word) ? 'u' : '';

  // Convert scholarly IAST notation to common Manglish spellings before
  // slugify removes diacritics. The order distinguishes ത from ട, ഴ from ള.
  return (
    roman
      .replace(/l\u0324/g, 'zh')
      .replace(/ṛ/g, 'ri')
      .replace(/[śṣ]/g, 'sh')
      .replace(/ñ+/g, 'nj')
      .replace(/ṅ+/g, 'ng')
      .replace(/ṃg/g, 'ng')
      .replace(/ṃ/g, 'm')
      .replace(/mp/g, 'mb')
      .replace(/ph/g, 'f')
      .replace(/c+h?/g, 'ch')
      .replace(/t+h?/g, 'th')
      .replace(/nṟ/g, 'nt')
      .replace(/ppaṟṟ/g, 'patt')
      .replace(/ṟṟ/g, 'tt')
      .replace(/ā(?=ḻ)/g, 'a')
      .replace(/ā/g, 'aa')
      .replace(/ī/g, 'ee')
      .replace(/ū/g, 'oo') + ending
  );
}

const otherIndicScripts: [RegExp, string][] = [
  [/\p{Script=Devanagari}+/gu, 'devanagari'],
  [/\p{Script=Tamil}+/gu, 'tamil'],
  [/\p{Script=Kannada}+/gu, 'kannada'],
  [/\p{Script=Telugu}+/gu, 'telugu'],
  [/\p{Script=Bengali}+/gu, 'bengali'],
  [/\p{Script=Gujarati}+/gu, 'gujarati'],
  [/\p{Script=Gurmukhi}+/gu, 'gurmukhi'],
  [/\p{Script=Oriya}+/gu, 'oriya'],
];

export function storySlug(title: string): string {
  let text = title
    .normalize('NFC')
    // Some imported titles have a space before a final cluster, e.g. ഹി ന്ദ്.
    .replace(/(\p{Script=Malayalam})\s+((?:[ക-ഹ]്){2,})(?=\s|$)/gu, '$1$2')
    .replace(/[\u0d00-\u0d7f\u200c\u200d]+/gu, manglish);
  for (const [script, name] of otherIndicScripts) {
    text = text.replace(script, (word) => Sanscript.t(word, name, 'iast'));
  }
  const value = slugify(text.normalize('NFD').replace(/\p{M}/gu, ''))
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 80)
    .replace(/^-+|-+$/g, '');
  // /stories/published is a collection endpoint, and UUIDs identify records.
  if (
    value === 'published' ||
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value)
  ) {
    return 'work-' + value;
  }
  return value || 'work';
}

// The first work owns the unsuffixed slug. Keep subsequent URLs within the
// same length limit, including their suffix.
export function numberedSlug(base: string, number: number): string {
  if (number === 1) return base;
  const suffix = '-' + number;
  return base.slice(0, 80 - suffix.length).replace(/-+$/, '') + suffix;
}
