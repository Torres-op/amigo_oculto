import { describe, expect, it } from "vitest";
import { budgetToInputValue, formatBudgetInput } from "@/lib/budget";
import { groupDetailsSchema } from "@/lib/validation";

describe("formatBudgetInput", () => {
  it("formats typed digits as cents in Brazilian reais", () => {
    expect(formatBudgetInput("1")).toBe("R$ 0,01");
    expect(formatBudgetInput("10000")).toBe("R$ 100,00");
    expect(formatBudgetInput("123456")).toBe("R$ 1.234,56");
  });

  it("ignores letters, symbols and leading zeros", () => {
    expect(formatBudgetInput("R$ 1a5b0,00")).toBe("R$ 150,00");
    expect(formatBudgetInput("00050")).toBe("R$ 0,50");
    expect(formatBudgetInput("abc")).toBe("");
  });

  it("limits the amount of digits", () => {
    expect(formatBudgetInput("12345678901")).toBe("R$ 1.234.567,89");
  });
});

describe("budgetToInputValue", () => {
  it("keeps values already saved with cents", () => {
    expect(budgetToInputValue("R$ 150,00")).toBe("R$ 150,00");
  });

  it("reads older values without cents as whole reais", () => {
    expect(budgetToInputValue("R$ 100")).toBe("R$ 100,00");
  });

  it("returns an empty value when nothing was saved", () => {
    expect(budgetToInputValue(null)).toBe("");
  });
});

describe("budget validation", () => {
  const parse = (budget: string) =>
    groupDetailsSchema.safeParse({ name: "Natal", eventDate: "", budget });

  it("accepts masked values and empty values", () => {
    expect(parse("R$ 1.234,56").success).toBe(true);
    expect(parse("").success).toBe(true);
  });

  it("rejects letters and other symbols", () => {
    expect(parse("cem reais").success).toBe(false);
    expect(parse("R$ 100,00!").success).toBe(false);
  });
});
