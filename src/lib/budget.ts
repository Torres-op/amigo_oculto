export const MAX_BUDGET_DIGITS = 9;

export const BUDGET_PATTERN = /^R\$ \d{1,3}(\.\d{3})*(,\d{2})?$/;

export function formatBudgetInput(raw: string): string {
  const digits = raw
    .replace(/\D/g, "")
    .replace(/^0+/, "")
    .slice(0, MAX_BUDGET_DIGITS);

  if (!digits) {
    return "";
  }

  const padded = digits.padStart(3, "0");
  const reais = String(Number(padded.slice(0, -2))).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ".",
  );
  const cents = padded.slice(-2);

  return `R$ ${reais},${cents}`;
}

export function budgetToInputValue(stored: string | null): string {
  if (!stored) {
    return "";
  }

  if (/,\d{2}$/.test(stored)) {
    return formatBudgetInput(stored);
  }

  const digits = stored.replace(/\D/g, "");

  return digits ? formatBudgetInput(`${digits}00`) : "";
}
