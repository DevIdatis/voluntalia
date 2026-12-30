import { z } from "zod";
import { msg } from "@/i18n";

/** Misma política que la API (validators/common.js). */
export const passwordSchema = z
  .string()
  .min(8, msg("Password must be at least 8 characters long"))
  .max(128, msg("Password must be no more than 128 characters long"))
  .regex(/[a-z]/, msg("Password must contain at least one lowercase letter"))
  .regex(/[A-Z]/, msg("Password must contain at least one uppercase letter"))
  .regex(/\d/, msg("Password must contain at least one number"))
  .regex(/[^A-Za-z0-9\s]/, msg("Password must contain at least one special character"));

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
