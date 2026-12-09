import { randomReadableString } from "@/lib/tokens";

const MAX_SLUG_BASE_LENGTH = 40;
const SLUG_SUFFIX_LENGTH = 6;
const FALLBACK_SLUG_BASE = "amigo-secreto";

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_BASE_LENGTH)
    .replace(/-+$/g, "");
}

export function createGroupSlug(name: string): string {
  const base = slugify(name) || FALLBACK_SLUG_BASE;

  return `${base}-${randomReadableString(SLUG_SUFFIX_LENGTH)}`;
}
