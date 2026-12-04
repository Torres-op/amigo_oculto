import { describe, expect, it } from "vitest";
import {
  DrawError,
  drawCycle,
  insertIntoCycle,
  removeFromCycle,
  type Assignments,
  type Exclusion,
} from "@/lib/draw";

const RUNS = 300;

function isSingleCycle(assignments: Assignments): boolean {
  const givers = [...assignments.keys()];

  if (givers.length === 0) {
    return false;
  }

  const visited = new Set<string>();
  let current = givers[0];

  for (let step = 0; step < givers.length; step++) {
    if (visited.has(current)) {
      return false;
    }

    visited.add(current);

    const next = assignments.get(current);

    if (next === undefined) {
      return false;
    }

    current = next;
  }

  return current === givers[0] && visited.size === givers.length;
}

function hasSelfAssignment(assignments: Assignments): boolean {
  return [...assignments].some(([giver, receiver]) => giver === receiver);
}

function violatesExclusions(
  assignments: Assignments,
  exclusions: readonly Exclusion[],
): boolean {
  return exclusions.some(
    ([a, b]) => assignments.get(a) === b || assignments.get(b) === a,
  );
}

function changedGivers(before: Assignments, after: Assignments): string[] {
  return [...before.keys()].filter(
    (giver) => after.has(giver) && after.get(giver) !== before.get(giver),
  );
}

function cycleFrom(order: readonly string[]): Map<string, string> {
  return new Map(
    order.map((giver, index) => [giver, order[(index + 1) % order.length]]),
  );
}

describe("drawCycle", () => {
  const ids = ["ana", "bruno", "carla", "davi", "elisa"];

  it("assigns every participant exactly once as giver and receiver", () => {
    const result = drawCycle(ids, []);

    expect([...result.keys()].sort()).toEqual([...ids].sort());
    expect([...result.values()].sort()).toEqual([...ids].sort());
  });

  it("never assigns someone to themselves", () => {
    for (let run = 0; run < RUNS; run++) {
      expect(hasSelfAssignment(drawCycle(ids, []))).toBe(false);
    }
  });

  it("always forms a single cycle", () => {
    for (let run = 0; run < RUNS; run++) {
      expect(isSingleCycle(drawCycle(ids, []))).toBe(true);
    }
  });

  it("respects exclusions in both directions", () => {
    const exclusions: Exclusion[] = [
      ["ana", "bruno"],
      ["carla", "davi"],
    ];

    for (let run = 0; run < RUNS; run++) {
      const result = drawCycle(ids, exclusions);

      expect(violatesExclusions(result, exclusions)).toBe(false);
      expect(isSingleCycle(result)).toBe(true);
    }
  });

  it("works with the minimum of three participants", () => {
    const result = drawCycle(["ana", "bruno", "carla"], []);

    expect(isSingleCycle(result)).toBe(true);
    expect(hasSelfAssignment(result)).toBe(false);
  });

  it("produces different results across draws", () => {
    const results = new Set(
      Array.from({ length: 50 }, () => JSON.stringify([...drawCycle(ids, [])])),
    );

    expect(results.size).toBeGreaterThan(1);
  });

  it("does not mutate the input list", () => {
    const input = [...ids];

    drawCycle(input, []);

    expect(input).toEqual(ids);
  });

  it("throws with fewer than three participants", () => {
    expect(() => drawCycle(["ana", "bruno"], [])).toThrow(DrawError);
  });

  it("throws when the list has duplicated ids", () => {
    expect(() => drawCycle(["ana", "bruno", "ana"], [])).toThrow(DrawError);
  });

  it("throws a clear error when exclusions make the draw impossible", () => {
    const exclusions: Exclusion[] = [
      ["ana", "bruno"],
      ["ana", "carla"],
    ];

    expect(() => drawCycle(["ana", "bruno", "carla"], exclusions)).toThrow(
      "Não foi possível sortear com essas restrições. Remova algumas exclusões.",
    );
  });
});

describe("insertIntoCycle", () => {
  const original = cycleFrom(["ana", "bruno", "carla", "davi"]);

  it("keeps a single cycle including the new participant", () => {
    for (let run = 0; run < RUNS; run++) {
      const { assignments } = insertIntoCycle(original, "elisa", []);

      expect(assignments.size).toBe(original.size + 1);
      expect(assignments.has("elisa")).toBe(true);
      expect(isSingleCycle(assignments)).toBe(true);
      expect(hasSelfAssignment(assignments)).toBe(false);
    }
  });

  it("changes the receiver of only one existing participant", () => {
    for (let run = 0; run < RUNS; run++) {
      const { assignments, changedGiverId } = insertIntoCycle(
        original,
        "elisa",
        [],
      );

      expect(changedGivers(original, assignments)).toEqual([changedGiverId]);
      expect(assignments.get(changedGiverId)).toBe("elisa");
      expect(assignments.get("elisa")).toBe(original.get(changedGiverId));
    }
  });

  it("respects exclusions for the new participant", () => {
    const exclusions: Exclusion[] = [["elisa", "ana"]];

    for (let run = 0; run < RUNS; run++) {
      const { assignments } = insertIntoCycle(original, "elisa", exclusions);

      expect(violatesExclusions(assignments, exclusions)).toBe(false);
      expect(isSingleCycle(assignments)).toBe(true);
    }
  });

  it("does not mutate the original assignments", () => {
    const snapshot = [...original];

    insertIntoCycle(original, "elisa", []);

    expect([...original]).toEqual(snapshot);
  });

  it("throws when no link can receive the new participant", () => {
    const exclusions: Exclusion[] = [
      ["elisa", "ana"],
      ["elisa", "carla"],
    ];

    expect(() => insertIntoCycle(original, "elisa", exclusions)).toThrow(
      DrawError,
    );
  });

  it("throws when the participant is already in the cycle", () => {
    expect(() => insertIntoCycle(original, "bruno", [])).toThrow(DrawError);
  });
});

describe("removeFromCycle", () => {
  const original = cycleFrom(["ana", "bruno", "carla", "davi", "elisa"]);

  it("removes the participant and keeps a single cycle", () => {
    const { assignments } = removeFromCycle(original, "carla");

    expect(assignments.has("carla")).toBe(false);
    expect([...assignments.values()]).not.toContain("carla");
    expect(assignments.size).toBe(original.size - 1);
    expect(isSingleCycle(assignments)).toBe(true);
    expect(hasSelfAssignment(assignments)).toBe(false);
  });

  it("changes the receiver of only the giver of the removed participant", () => {
    const { assignments, changedGiverId } = removeFromCycle(original, "carla");

    expect(changedGiverId).toBe("bruno");
    expect(assignments.get("bruno")).toBe("davi");
    expect(changedGivers(original, assignments)).toEqual(["bruno"]);
  });

  it("returns no warning when the new link respects exclusions", () => {
    const { warning } = removeFromCycle(original, "carla", [["ana", "davi"]]);

    expect(warning).toBeNull();
  });

  it("returns a warning when the new link violates exclusions", () => {
    const exclusions: Exclusion[] = [["davi", "bruno"]];
    const { assignments, warning } = removeFromCycle(
      original,
      "carla",
      exclusions,
    );

    expect(warning).toEqual(expect.any(String));
    expect(violatesExclusions(assignments, exclusions)).toBe(true);
  });

  it("does not mutate the original assignments", () => {
    const snapshot = [...original];

    removeFromCycle(original, "carla");

    expect([...original]).toEqual(snapshot);
  });

  it("throws when the participant is not in the cycle", () => {
    expect(() => removeFromCycle(original, "fabio")).toThrow(DrawError);
  });

  it("throws when fewer than three participants would remain", () => {
    const small = cycleFrom(["ana", "bruno", "carla"]);

    expect(() => removeFromCycle(small, "ana")).toThrow(DrawError);
  });
});
