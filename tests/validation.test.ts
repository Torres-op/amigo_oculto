import { describe, expect, it } from "vitest";
import {
  addParticipantSchema,
  adminTokenSchema,
  cleanName,
  createGroupSchema,
  exclusionPairSchema,
  groupDetailsSchema,
  normalizeName,
  organizerEmailSchema,
  renameParticipantSchema,
  toFieldErrors,
} from "@/lib/validation";

const validInput = {
  name: "  Natal da Família Silva  ",
  eventDate: "2026-12-24",
  budget: "R$ 100",
  participants: ["Ana", "Bruno", "Carla"],
  exclusions: [["Ana", "Bruno"]],
};

describe("normalizeName", () => {
  it("ignores case, accents and extra spaces", () => {
    expect(normalizeName("  José   da  SILVA ")).toBe("jose da silva");
    expect(normalizeName("Joao")).toBe(normalizeName("João"));
  });
});

describe("cleanName", () => {
  it("collapses internal spaces and trims", () => {
    expect(cleanName("  Tia   Maria ")).toBe("Tia Maria");
  });
});

describe("createGroupSchema", () => {
  it("parses a valid group", () => {
    const result = createGroupSchema.parse(validInput);

    expect(result.name).toBe("Natal da Família Silva");
    expect(result.eventDate?.toISOString()).toBe("2026-12-24T12:00:00.000Z");
    expect(result.budget).toBe("R$ 100");
    expect(result.participants).toEqual(["Ana", "Bruno", "Carla"]);
    expect(result.exclusions).toEqual([["Ana", "Bruno"]]);
  });

  it("turns empty optional fields into null", () => {
    const result = createGroupSchema.parse({
      ...validInput,
      eventDate: "",
      budget: "   ",
    });

    expect(result.eventDate).toBeNull();
    expect(result.budget).toBeNull();
  });

  it("rejects invalid dates", () => {
    const result = createGroupSchema.safeParse({
      ...validInput,
      eventDate: "2026-02-30",
    });

    expect(result.success).toBe(false);
  });

  it("requires at least three participants", () => {
    const result = createGroupSchema.safeParse({
      ...validInput,
      participants: ["Ana", "Bruno"],
      exclusions: [],
    });

    expect(result.success).toBe(false);
  });

  it("rejects duplicated names ignoring case and accents", () => {
    const result = createGroupSchema.safeParse({
      ...validInput,
      participants: ["João", "joao", "Carla"],
      exclusions: [],
    });

    expect(result.success).toBe(false);
  });

  it("rejects exclusions with unknown names", () => {
    const result = createGroupSchema.safeParse({
      ...validInput,
      exclusions: [["Ana", "Daniel"]],
    });

    expect(result.success).toBe(false);
  });

  it("rejects exclusions with the same person twice", () => {
    const result = createGroupSchema.safeParse({
      ...validInput,
      exclusions: [["Ana", "ana"]],
    });

    expect(result.success).toBe(false);
  });

  it("removes duplicated exclusions in any order", () => {
    const result = createGroupSchema.parse({
      ...validInput,
      exclusions: [
        ["Ana", "Bruno"],
        ["bruno", "ana"],
      ],
    });

    expect(result.exclusions).toHaveLength(1);
  });

  it("rejects non array participants", () => {
    const result = createGroupSchema.safeParse({
      ...validInput,
      participants: null,
    });

    expect(result.success).toBe(false);
  });
});

describe("toFieldErrors", () => {
  it("keeps the first message of each known field", () => {
    const result = createGroupSchema.safeParse({
      ...validInput,
      name: "",
      participants: ["Ana"],
      exclusions: [],
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      const errors = toFieldErrors(result.error, ["name", "participants"]);

      expect(errors.name).toBe("Informe o nome do evento.");
      expect(errors.participants).toBeDefined();
    }
  });
});

describe("groupDetailsSchema", () => {
  it("parses the editable group fields", () => {
    expect(
      groupDetailsSchema.parse({ name: " Natal ", eventDate: "", budget: "" }),
    ).toEqual({ name: "Natal", eventDate: null, budget: null });
  });
});

describe("addParticipantSchema", () => {
  it("accepts a name with an optional exclusion", () => {
    expect(
      addParticipantSchema.parse({ name: " Tia  Rosa ", exclusionWith: "" }),
    ).toEqual({ name: "Tia Rosa", exclusionWith: null });
  });

  it("rejects malformed exclusion ids", () => {
    expect(
      addParticipantSchema.safeParse({ name: "Rosa", exclusionWith: "abc" })
        .success,
    ).toBe(false);
  });
});

describe("adminTokenSchema", () => {
  it("accepts only 43 character base64url tokens", () => {
    expect(adminTokenSchema.safeParse("a".repeat(43)).success).toBe(true);
    expect(adminTokenSchema.safeParse("a".repeat(42)).success).toBe(false);
    expect(adminTokenSchema.safeParse(`${"a".repeat(42)}/`).success).toBe(false);
  });
});

describe("organizerEmailSchema", () => {
  it("allows an empty value", () => {
    expect(organizerEmailSchema.parse("")).toBeNull();
    expect(organizerEmailSchema.parse("   ")).toBeNull();
  });

  it("trims and lowercases a valid e-mail", () => {
    expect(organizerEmailSchema.parse("  Vo.Lourdes@Exemplo.com ")).toBe(
      "vo.lourdes@exemplo.com",
    );
  });

  it("rejects an invalid e-mail with a clear message", () => {
    const result = organizerEmailSchema.safeParse("lourdes@");

    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(
      "Informe um e-mail válido ou deixe em branco.",
    );
    expect(
      organizerEmailSchema.safeParse(`${"a".repeat(250)}@x.com`).success,
    ).toBe(false);
  });
});

describe("exclusionPairSchema", () => {
  const first = "64b7f0c2a1b2c3d4e5f60718";
  const second = "64b7f0c2a1b2c3d4e5f60719";

  it("accepts two different participant ids", () => {
    expect(exclusionPairSchema.parse({ first, second })).toEqual({
      first,
      second,
    });
  });

  it("rejects missing, malformed or repeated people", () => {
    expect(exclusionPairSchema.safeParse({ first, second: "" }).error?.issues[0].message).toBe(
      "Escolha as duas pessoas do par.",
    );
    expect(exclusionPairSchema.safeParse({ first, second: "abc" }).success).toBe(
      false,
    );
    expect(
      exclusionPairSchema.safeParse({ first, second: first }).error?.issues[0]
        .message,
    ).toBe("Escolha duas pessoas diferentes.");
  });
});

describe("renameParticipantSchema", () => {
  it("cleans the new name", () => {
    expect(renameParticipantSchema.parse({ name: "  Tia   Rosa " })).toEqual({
      name: "Tia Rosa",
    });
  });

  it("rejects empty and too long names", () => {
    expect(renameParticipantSchema.safeParse({ name: "   " }).success).toBe(
      false,
    );
    expect(
      renameParticipantSchema.safeParse({ name: "a".repeat(81) }).success,
    ).toBe(false);
  });
});
