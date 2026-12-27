import { expect, it } from 'vitest';
import { LANGUAGES, STRINGS } from '../i18n/strings';
import { isTyped } from './typedWord';

it.each(LANGUAGES)('takes the word of %s as a phone would type it, and no less', (language) => {
  const word = STRINGS[language].deleteWord;
  const capital = word.charAt(0).toUpperCase() + word.slice(1);
  expect(isTyped(word, word)).toBe(true);
  expect(isTyped(` ${capital} `, word)).toBe(true);
  expect(isTyped(word.slice(0, -1), word)).toBe(false);
  expect(isTyped('', word)).toBe(false);
});
