interface FormMessageProps {
  state: { status: string; message?: string };
}

export function FormMessage({ state }: FormMessageProps) {
  if (!state.message) {
    return null;
  }

  const isError = state.status === "error";

  return (
    <p
      role={isError ? "alert" : "status"}
      className={
        isError
          ? "rounded-xl border border-wine/30 bg-wine/5 px-4 py-3 text-sm font-medium text-wine"
          : "rounded-xl border border-pine/30 bg-pine/5 px-4 py-3 text-sm font-medium text-pine"
      }
    >
      {state.message}
    </p>
  );
}
