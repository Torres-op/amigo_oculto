interface FormMessageProps {
  state: { status: string; message?: string };
}

const STYLES: Record<string, string> = {
  error: "border-wine/30 bg-wine/5 text-wine",
  warning: "border-gold/50 bg-gold-soft/50 text-foreground",
  success: "border-pine/30 bg-pine/5 text-pine",
};

export function FormMessage({ state }: FormMessageProps) {
  if (!state.message) {
    return null;
  }

  const isAlert = state.status === "error" || state.status === "warning";

  return (
    <p
      role={isAlert ? "alert" : "status"}
      className={`rounded-xl border px-4 py-3 text-sm font-medium ${STYLES[state.status] ?? STYLES.success}`}
    >
      {state.message}
    </p>
  );
}
