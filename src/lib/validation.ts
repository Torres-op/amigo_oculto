import { z } from "zod";
import { BUDGET_PATTERN } from "@/lib/budget";

export const MIN_GROUP_PARTICIPANTS = 3;
export const MAX_GROUP_PARTICIPANTS = 100;
export const MAX_GROUP_EXCLUSIONS = 200;
export const MAX_PARTICIPANT_NAME_LENGTH = 80;
export const MAX_GROUP_NAME_LENGTH = 120;
export const MAX_BUDGET_LENGTH = 60;

export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T12:00:00.000Z`);

  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const participantNameSchema = z
  .string()
  .transform(cleanName)
  .pipe(
    z
      .string()
      .min(1, "Os nomes dos participantes não podem ficar vazios.")
      .max(
        MAX_PARTICIPANT_NAME_LENGTH,
        `Cada nome pode ter no máximo ${MAX_PARTICIPANT_NAME_LENGTH} caracteres.`,
      ),
  );

const groupNameSchema = z
  .string()
  .trim()
  .min(2, "Informe o nome do evento.")
  .max(
    MAX_GROUP_NAME_LENGTH,
    `O nome do evento pode ter no máximo ${MAX_GROUP_NAME_LENGTH} caracteres.`,
  );

const eventDateSchema = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || isValidIsoDate(value),
    "Informe uma data válida.",
  )
  .transform((value) =>
    value === "" ? null : new Date(`${value}T12:00:00.000Z`),
  );

const budgetSchema = z
  .string()
  .trim()
  .max(
    MAX_BUDGET_LENGTH,
    `O valor sugerido pode ter no máximo ${MAX_BUDGET_LENGTH} caracteres.`,
  )
  .refine(
    (value) => value === "" || BUDGET_PATTERN.test(value),
    "Use apenas números no valor sugerido.",
  )
  .transform((value) => value || null);

export const groupDetailsSchema = z.object({
  name: groupNameSchema,
  eventDate: eventDateSchema,
  budget: budgetSchema,
});

export const addParticipantSchema = z.object({
  name: participantNameSchema,
  exclusionWith: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^[a-f0-9]{24}$/i.test(value),
      "Escolha uma pessoa da lista.",
    )
    .transform((value) => value || null),
});

export const adminTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

export type GroupDetailsInput = z.output<typeof groupDetailsSchema>;

export type AddParticipantInput = z.output<typeof addParticipantSchema>;

export type GroupDetailsField = keyof z.input<typeof groupDetailsSchema>;

export const createGroupSchema = z
  .object({
    name: groupNameSchema,
    eventDate: eventDateSchema,
    budget: budgetSchema,
    participants: z
      .array(participantNameSchema, "Lista de participantes inválida.")
      .min(
        MIN_GROUP_PARTICIPANTS,
        `Adicione pelo menos ${MIN_GROUP_PARTICIPANTS} participantes.`,
      )
      .max(
        MAX_GROUP_PARTICIPANTS,
        `O grupo pode ter no máximo ${MAX_GROUP_PARTICIPANTS} participantes.`,
      )
      .refine(
        (names) => new Set(names.map(normalizeName)).size === names.length,
        "Existem nomes repetidos. Use um sobrenome ou apelido para diferenciar.",
      ),
    exclusions: z
      .array(
        z.tuple([participantNameSchema, participantNameSchema]),
        "Lista de pares proibidos inválida.",
      )
      .max(
        MAX_GROUP_EXCLUSIONS,
        `Você pode cadastrar no máximo ${MAX_GROUP_EXCLUSIONS} pares proibidos.`,
      ),
  })
  .superRefine((data, context) => {
    const knownNames = new Set(data.participants.map(normalizeName));

    data.exclusions.forEach(([first, second], index) => {
      const firstKey = normalizeName(first);
      const secondKey = normalizeName(second);

      if (!knownNames.has(firstKey) || !knownNames.has(secondKey)) {
        context.addIssue({
          code: "custom",
          path: ["exclusions", index],
          message: "Um par proibido usa um nome que não está na lista.",
        });
      } else if (firstKey === secondKey) {
        context.addIssue({
          code: "custom",
          path: ["exclusions", index],
          message: "Um par proibido precisa ter duas pessoas diferentes.",
        });
      }
    });
  })
  .transform((data) => {
    const canonicalNames = new Map(
      data.participants.map((name) => [normalizeName(name), name]),
    );
    const seenPairs = new Set<string>();
    const exclusions: [string, string][] = [];

    for (const [first, second] of data.exclusions) {
      const keys = [normalizeName(first), normalizeName(second)].sort();
      const pairKey = keys.join("\u0000");

      if (!seenPairs.has(pairKey)) {
        seenPairs.add(pairKey);
        exclusions.push([
          canonicalNames.get(keys[0]) ?? first,
          canonicalNames.get(keys[1]) ?? second,
        ]);
      }
    }

    return { ...data, exclusions };
  });

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Informe o seu e-mail.")
  .max(254, "Informe um e-mail válido.")
  .pipe(z.email("Informe um e-mail válido."));

export const organizerEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Informe um e-mail válido.")
  .refine(
    (value) => value === "" || z.email().safeParse(value).success,
    "Informe um e-mail válido ou deixe em branco.",
  )
  .transform((value) => value || null);

const participantIdSchema = z
  .string()
  .trim()
  .min(1, "Escolha as duas pessoas do par.")
  .regex(/^[a-f0-9]{24}$/i, "Escolha uma pessoa da lista.");

export const exclusionPairSchema = z
  .object({
    first: participantIdSchema,
    second: participantIdSchema,
  })
  .refine((pair) => pair.first !== pair.second, {
    message: "Escolha duas pessoas diferentes.",
    path: ["second"],
  });

export const renameParticipantSchema = z.object({
  name: participantNameSchema,
});

export type ExclusionPairInput = z.output<typeof exclusionPairSchema>;

export const otpCodeSchema = z
  .string()
  .transform((value) => value.replace(/\D/g, ""))
  .pipe(z.string().length(6, "Digite os 6 números do código."));

export const MAX_WISH_TITLE_LENGTH = 200;
export const MAX_WISH_NOTE_LENGTH = 500;
export const MAX_WISH_PRICE_LENGTH = 60;
export const MAX_URL_LENGTH = 2048;

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function optionalText(maxLength: number, message: string) {
  return z
    .string()
    .trim()
    .max(maxLength, message)
    .transform((value) => value || null);
}

const wishTitleSchema = z
  .string()
  .trim()
  .min(1, "Informe o nome do presente.")
  .max(
    MAX_WISH_TITLE_LENGTH,
    `O nome pode ter no máximo ${MAX_WISH_TITLE_LENGTH} caracteres.`,
  );

const wishNoteSchema = optionalText(
  MAX_WISH_NOTE_LENGTH,
  `A observação pode ter no máximo ${MAX_WISH_NOTE_LENGTH} caracteres.`,
);

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(MAX_URL_LENGTH)
  .transform((value) => (value && isHttpUrl(value) ? value : null));

export const wishInputSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("link"),
    url: z
      .string()
      .trim()
      .min(1, "Cole o link do produto.")
      .max(MAX_URL_LENGTH, "O link é muito longo.")
      .refine(isHttpUrl, "Use um link que comece com http:// ou https://."),
    title: wishTitleSchema,
    image: optionalHttpUrlSchema,
    price: optionalText(MAX_WISH_PRICE_LENGTH, "Preço inválido."),
    note: wishNoteSchema,
  }),
  z.object({
    type: z.literal("text"),
    title: wishTitleSchema,
    note: wishNoteSchema,
  }),
]);

export const wishUpdateSchema = z.object({
  title: wishTitleSchema,
  note: wishNoteSchema,
});

export type WishInput = z.output<typeof wishInputSchema>;

export type WishUpdate = z.output<typeof wishUpdateSchema>;

export type CreateGroupInput = z.output<typeof createGroupSchema>;

export type CreateGroupField = keyof z.input<typeof createGroupSchema>;

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

export function toFieldErrors<Field extends string>(
  error: z.ZodError,
  fields: readonly Field[],
): FieldErrors<Field> {
  const errors: FieldErrors<Field> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (
      typeof field === "string" &&
      (fields as readonly string[]).includes(field) &&
      !errors[field as Field]
    ) {
      errors[field as Field] = issue.message;
    }
  }

  return errors;
}
