/** Whether the word asked for before something that cannot be undone was typed: a phone may add a space or a capital. */
export const isTyped = (typed: string, word: string): boolean =>
  typed.trim().toLocaleLowerCase() === word.trim().toLocaleLowerCase();
