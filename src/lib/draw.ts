import { randomInt } from "node:crypto";

export type Exclusion = readonly [string, string];

export type Assignments = ReadonlyMap<string, string>;

export const MIN_PARTICIPANTS = 3;
export const MAX_DRAW_ATTEMPTS = 1000;

export class DrawError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DrawError";
  }
}

export interface InsertResult {
  assignments: Map<string, string>;
  changedGiverId: string;
}

export interface RemoveResult {
  assignments: Map<string, string>;
  changedGiverId: string;
  warning: string | null;
}

function exclusionKey(a: string, b: string): string {
  return a < b ? `${a}\u0000${b}` : `${b}\u0000${a}`;
}

function buildExclusionSet(exclusions: readonly Exclusion[]): Set<string> {
  return new Set(exclusions.map(([a, b]) => exclusionKey(a, b)));
}

function isExcluded(
  excluded: Set<string>,
  giverId: string,
  receiverId: string,
): boolean {
  return excluded.has(exclusionKey(giverId, receiverId));
}

function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function cycleRespectsExclusions(
  order: readonly string[],
  excluded: Set<string>,
): boolean {
  return order.every(
    (giverId, index) =>
      !isExcluded(excluded, giverId, order[(index + 1) % order.length]),
  );
}

export function drawCycle(
  ids: readonly string[],
  exclusions: readonly Exclusion[],
): Map<string, string> {
  if (new Set(ids).size !== ids.length) {
    throw new DrawError("Existem participantes repetidos na lista.");
  }

  if (ids.length < MIN_PARTICIPANTS) {
    throw new DrawError(
      `É preciso ter pelo menos ${MIN_PARTICIPANTS} participantes para sortear.`,
    );
  }

  const excluded = buildExclusionSet(exclusions);

  for (let attempt = 0; attempt < MAX_DRAW_ATTEMPTS; attempt++) {
    const order = shuffle(ids);

    if (cycleRespectsExclusions(order, excluded)) {
      return new Map(
        order.map((giverId, index) => [
          giverId,
          order[(index + 1) % order.length],
        ]),
      );
    }
  }

  throw new DrawError(
    "Não foi possível sortear com essas restrições. Remova algumas exclusões.",
  );
}

export function insertIntoCycle(
  assignments: Assignments,
  newId: string,
  exclusions: readonly Exclusion[],
): InsertResult {
  if (assignments.has(newId)) {
    throw new DrawError("Essa pessoa já participa do sorteio.");
  }

  const excluded = buildExclusionSet(exclusions);
  const candidates = [...assignments].filter(
    ([giverId, receiverId]) =>
      !isExcluded(excluded, giverId, newId) &&
      !isExcluded(excluded, newId, receiverId),
  );

  if (candidates.length === 0) {
    throw new DrawError(
      "Não foi possível incluir essa pessoa respeitando as exclusões. Refaça o sorteio.",
    );
  }

  const [giverId, receiverId] = candidates[randomInt(0, candidates.length)];
  const result = new Map(assignments);

  result.set(giverId, newId);
  result.set(newId, receiverId);

  return { assignments: result, changedGiverId: giverId };
}

export function removeFromCycle(
  assignments: Assignments,
  removedId: string,
  exclusions: readonly Exclusion[] = [],
): RemoveResult {
  const receiverId = assignments.get(removedId);

  if (receiverId === undefined) {
    throw new DrawError("Essa pessoa não participa do sorteio.");
  }

  if (assignments.size - 1 < MIN_PARTICIPANTS) {
    throw new DrawError(
      `O sorteio precisa de pelo menos ${MIN_PARTICIPANTS} participantes.`,
    );
  }

  const giverId = [...assignments].find(
    ([, currentReceiverId]) => currentReceiverId === removedId,
  )?.[0];

  if (giverId === undefined) {
    throw new DrawError("O sorteio atual está inconsistente. Refaça o sorteio.");
  }

  const result = new Map(assignments);

  result.delete(removedId);
  result.set(giverId, receiverId);

  const warning = isExcluded(buildExclusionSet(exclusions), giverId, receiverId)
    ? "A remoção formou um par que viola as exclusões. Recomendamos refazer o sorteio."
    : null;

  return { assignments: result, changedGiverId: giverId, warning };
}
