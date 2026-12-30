import { describe, expect, it } from 'vitest';
import { manglishPattern } from './manglish-search.js';

describe('Manglish catalog search', () => {
  it.each([
    ['മഴ', 'mazha'],
    ['മഴയൊഴിയാത്ത മലനിരകൾ', ' MAZH '],
    ['മലയാളി ദൈവങ്ങൾ', 'malayali daivangal'],
    ['മലയാളി ദൈവങ്ങൾ', 'malayalee  daivangal'],
    ['മലയാളി ദൈവങ്ങൾ', 'malayali deivangal'],
    ['കവിത മാംസഭോജിയാണ്', 'kavitha'],
    ['കവിത മാംസഭോജിയാണ്', 'kavita mamsabhojiyanu'],
    ['ശബ്ദിക്കാത്ത', 'shabdikkatha'],
    ['തോർച്ച', 'thorcha'],
    ['തോർച്ച'.normalize('NFD'), 'thorcha'],
    ['മൈൻഡ് ഗെയിം', 'maind geyim'],
    ['മമ്മിഫിക്കേഷൻ', 'mammifikeshan'],
    ['മാതംഗലീലയിലെ പെൺപകർന്നാട്ടങ്ങൾ', 'mathangaleelayile penpakarnnattangal'],
    ['അവളെപ്പറ്റി', 'avalepatti'],
    ['മുളച്ചുപൊന്തിയ തളിര്', 'mulachuponthiya thaliru'],
    [
      'മരണവീട്ടില്\u200d തനിച്ചിരിക്കുമ്പോള്\u200d',
      'maranaveettil thanichirikkumbol',
    ],
    ['മരണവീട്ടിൽ തനിച്ചിരിക്കുമ്പോൾ', 'maranaveettil thanichirikkumbol'],
    ['പാമ്പ്', 'paambu'],
    ['പാമ്പ്', 'paampu'],
    ['പാമ്പ്', 'pamb'],
    ['സ്രഷ്ടാവിന്റെ കയ്യൊപ്പ്', 'srashtavinte kayyoppu'],
    ['സഫറുൽ ഹി ന്ദ്', 'safarul hind'],
    ['കൃഷ്ണ', 'krishna'],
    ['എം മുകുന്ദൻ', 'mukundan'],
    ['കഥ', 'katha'],
    ['ഞാൻ', 'njaan'],
    ['കേരളം', 'keralam'],
  ])('finds %s with "%s"', (title, query) => {
    const pattern = manglishPattern(query);
    expect(pattern).not.toBeNull();
    expect(title).toMatch(new RegExp(pattern!, 'u'));
  });

  it.each([
    ['mazha', 'മല'],
    ['mazha', 'മിഴി'],
    ['zzzz', 'മഴ'],
    ['kavitha', 'കഥ'],
    ['ma', 'മീൻ'],
    ['paambu', 'English only'],
  ])('does not match "%s" against %s', (query, title) => {
    expect(title).not.toMatch(new RegExp(manglishPattern(query)!, 'u'));
  });

  it.each([
    '',
    ' ',
    'a',
    'മഴ',
    'test 123',
    '.*',
    'a+b',
    '100%',
    'a_b',
    'a'.repeat(201),
  ])('leaves "%s" to literal search', (query) =>
    expect(manglishPattern(query)).toBeNull(),
  );
});
