import { describe, expect, it } from 'vitest';
import { manglishPattern } from './manglish-search.js';
import { numberedSlug, storySlug } from './story-slug.js';

describe('work URLs', () => {
  it.each([
    ['മലയാളി ദൈവങ്ങൾ', 'malayali-daivangal'],
    ['മഴ', 'mazha'],
    ['പാമ്പ്', 'paambu'],
    ['അവളെപ്പറ്റി', 'avalepatti'],
    ['കവിത മാംസഭോജിയാണ്', 'kavitha-maamsabhojiyaanu'],
    ['സഫറുൽ ഹി ന്ദ്', 'safarul-hind'],
    [
      'മരണവീട്ടില്\u200d തനിച്ചിരിക്കുമ്പോള്\u200d',
      'maranaveettil-thanichirikkumbol',
    ],
    ['തോർച്ച', 'thorcha'],
    ['കൃഷ്ണൻ', 'krishnan'],
  ])('generates a searchable Manglish slug for %s', (title, expected) => {
    expect(storySlug(title)).toBe(expected);
    expect(storySlug(title.normalize('NFD'))).toBe(expected);
    expect(title).toMatch(new RegExp(manglishPattern(expected)!, 'u'));
  });

  it.each([
    [' മഴ — A Story! ', 'mazha-a-story'],
    ['An English Title', 'an-english-title'],
    ['தமிழ் கதை', 'tamil-katai'],
    ['हिन्दी कहानी', 'hindi-kahani'],
    ['അമ്മ', 'amma'],
    ['Published', 'work-published'],
    ['🌧️...', 'work'],
    ['../../?query#link', 'query-link'],
  ])('creates a valid path segment for %s', (title, expected) => {
    expect(storySlug(title)).toBe(expected);
  });

  it('keeps duplicates distinct within the length limit', () => {
    const base = storySlug('മഴ '.repeat(60));
    expect(numberedSlug('mazha', 1)).toBe('mazha');
    expect(numberedSlug('mazha', 2)).toBe('mazha-2');
    for (const n of [1, 2, 12, 100]) {
      expect(numberedSlug(base, n)).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(numberedSlug(base, n).length).toBeLessThanOrEqual(80);
    }
  });
});
