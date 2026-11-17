/** Polish plural: plural(1, 'fala', 'fale', 'fal') -> "1 fala", 3 -> "3 fale", 5 -> "5 fal". */
export function plural(n, one, few, many) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  let word = many;
  if (n === 1) word = one;
  else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) word = few;
  return `${n} ${word}`;
}

export const waves = (n) => plural(n, 'fala', 'fale', 'fal');
