export function maskEmail(email: string): string {
  const [localPart, domain] = email.split("@");

  if (!localPart || !domain) {
    return "***";
  }

  return `${localPart.slice(0, 2)}***@${domain}`;
}

export function compareNames(first: string, second: string): number {
  return first.localeCompare(second, "pt-BR", { sensitivity: "base" });
}
