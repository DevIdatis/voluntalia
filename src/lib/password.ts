const GROUPS = [
  "abcdefghijkmnpqrstuvwxyz",
  "ABCDEFGHJKLMNPQRSTUVWXYZ",
  "23456789",
  "!@#$%*+-?",
];
const LENGTH = 14;

// Descarta los valores que harían más probables unos caracteres que otros.
const randomIndex = (max: number): number => {
  const limit = 256 - (256 % max);
  const buffer = new Uint8Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % max;
};

const pick = (characters: string) => characters[randomIndex(characters.length)];

/** Contraseña aleatoria que cumple la política de la API, sin caracteres que se confundan. */
export const generatePassword = (): string => {
  const characters = GROUPS.map(pick);
  while (characters.length < LENGTH) characters.push(pick(GROUPS.join("")));

  for (let i = characters.length - 1; i > 0; i -= 1) {
    const j = randomIndex(i + 1);
    [characters[i], characters[j]] = [characters[j], characters[i]];
  }
  return characters.join("");
};
