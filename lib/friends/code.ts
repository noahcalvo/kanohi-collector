/** No vowels, and nothing that looks like something else, so a code is never a word or misread. */
export const CODE_CHARACTERS = "34679BCDFGHJKMNPQRTVWXYZ";
export const CODE_LENGTH = 8;

const IN_A_LINK = /[?&]code=([^&#\s]*)/i;
const CODE = new RegExp(`^[${CODE_CHARACTERS}]{${CODE_LENGTH}}$`);

/** The code in what someone typed or pasted, a whole link included, or null if there isn't one. */
export function readCode(typed: string): string | null {
  const [, linked] = IN_A_LINK.exec(typed) ?? [];
  const code = (linked ?? typed).replace(/[^0-9a-z]/gi, "").toUpperCase();
  return CODE.test(code) ? code : null;
}

export function showCode(code: string): string {
  return `${code.slice(0, CODE_LENGTH / 2)}-${code.slice(CODE_LENGTH / 2)}`;
}
