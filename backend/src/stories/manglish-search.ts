// Each vowel has an independent form and a sign following a consonant.
// A short 'a' is inherent in the consonant, so it has no written sign.
const vowels: Record<string, [string, string]> = {
  a: ['[അആ]', 'ാ?(?![ാിീുൂൃെേൈൊോൌൗ്])'],
  i: ['[ഇഈ]', '[ിീ]'],
  ee: ['[ഇഈഏ]', '[ിീേ]'],
  e: ['[എഏ]', '[െേ]'],
  u: ['[ഉഊ]', '[ുൂ]'],
  oo: ['[ഉഊഓ]', '[ുൂോ]'],
  // Malayalam vowel signs can also be stored as decomposed Unicode sequences.
  o: ['[ഒഓ]', '(?:[ൊോ]|[െേ]ാ)'],
  ai: ['ഐ', '(?:ൈ|െെ)'],
  au: ['ഔ', 'െ?[ൗൌ]'],
};

// Accept common spelling variants, including a single Latin consonant for
// a doubled Malayalam one (e.g. thorcha / thorchcha for തോർച്ച).
const consonants: Record<string, string> = {
  k: '[കഖ](?:്ക)?',
  g: '[ഗഘ](?:്ഗ)?',
  ng: '(?:ങ(?:്[ങകഗ])?|ം[ഗക])',
  ch: '[ചഛ](?:്ച)?',
  c: '[ചഛക](?:്[ചക])?',
  j: '[ജഝ](?:്ജ)?',
  nj: 'ഞ(?:്[ഞചജ])?',
  t: '(?:[തഥടഠ](?:്[തട])?|റ്റ)',
  d: '[ദധഡഢട](?:്[ദധഡട])?',
  n: '[നണൻൺ](?:്[നണ])?',
  nt: '(?:ന്റ|ന്ത|ണ്ട|ൻ[തട])',
  p: 'പ(?:്പ)?',
  b: '[ബഭ](?:്ബ)?',
  f: 'ഫ',
  m: 'മ(?:്മ)?',
  y: 'യ(?:്യ)?',
  r: '[രറർ]',
  l: '[ലളൽൾ](?:്[ലള])?',
  v: 'വ(?:്വ)?',
  z: 'ഴ',
  s: '[സശഷ](?:്[സശ])?',
  sh: '[ശഷസ](?:്ശ)?',
  h: 'ഹ',
};

// Older text can encode a chillu as a consonant, virama and zero-width joiner.
const optionalVirama = '(?:്[\u200c\u200d]?)?';
const optionalSpace = '[\\s-]*';

function wordPattern(word: string): string {
  const sounds =
    word
      .replace(/([bcdfghjklmnpqrstvwxyz])\1/g, '$1')
      .replace(/aa/g, 'a')
      .replace(/ei/g, 'ai')
      .replace(/ph/g, 'f')
      .replace(/([kgjtdbz])h/g, '$1')
      .replace(/w/g, 'v')
      .replace(/q/g, 'k')
      .replace(/x/g, 'ks')
      .match(/ai|au|ee|oo|ch|sh|ng|nj|nt|./g) ?? [];

  let pattern = '';
  let previousConsonant = false;
  for (let index = 0; index < sounds.length; index++) {
    const sound = sounds[index];
    const next = sounds[index + 1];
    const vowel = vowels[sound];
    if (previousConsonant && sound === 'r' && (next === 'i' || next === 'u')) {
      // "kri" in കൃഷ്ണ can also be spelled "kru".
      pattern += '(?:ൃ|്ര' + vowels[next][1] + ')';
      index++;
      previousConsonant = false;
    } else if (vowel) {
      // A final 'u' is often written with just a virama, as in പാമ്പ്.
      if (previousConsonant && sound === 'u' && !next) {
        pattern += '[ുൂ്]';
      } else {
        pattern += vowel[previousConsonant ? 1 : 0];
      }
      previousConsonant = false;
    } else {
      // Consonant clusters use a virama. Chillus and anusvara can stand alone.
      if (previousConsonant) pattern += optionalVirama;
      else if (index > 0) pattern += optionalSpace;
      // The cluster മ്പ is commonly typed as either "mp" or "mb".
      const letter =
        sound === 'b' && sounds[index - 1] === 'm'
          ? '[പബഭ]'
          : consonants[sound];
      pattern +=
        sound === 'm' && !vowels[next] ? '(?:ം|' + letter + ')' : letter;
      previousConsonant = true;
    }
  }
  return pattern;
}

/** Build a bounded PostgreSQL pattern exclusively from known sound mappings.
 * Other queries still use the catalog's ordinary literal search. */
export function manglishPattern(query: string): string | null {
  const text = query.trim().toLowerCase();
  if (
    text.length < 2 ||
    text.length > 200 ||
    !/^[a-z]+(?:[\s-]+[a-z]+)*$/.test(text)
  ) {
    return null;
  }
  return text
    .split(/[\s-]+/)
    .map(wordPattern)
    .join(optionalVirama + optionalSpace);
}
