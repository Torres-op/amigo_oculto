interface FormMessageProps {
  state: { status: string; message?: string };
}

const STYLES: Record<string, string> = {
  error: "border-berry bg-snow text-berry",
  warning: "border-tinsel bg-biscuit text-ink",
  success: "border-holly bg-snow text-holly-deep",
};

function StatusIcon({ status }: { status: string }) {
  if (status === "success") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="mt-0.5 size-5 shrink-0"
      >
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      className="mt-0.5 size-5 shrink-0"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5v.5" />
    </svg>
  );
}

export function FormMessage({ state }: FormMessageProps) {
  if (!state.message) {
    return null;
  }

  const isAlert = state.status === "error" || state.status === "warning";
  const status = STYLES[state.status] ? state.status : "success";

  return (
    <p
      role={isAlert ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-xl border-2 px-4 py-3 text-[0.9375rem] font-semibold text-pretty ${STYLES[status]}`}
    >
      <StatusIcon status={status} />
      <span>{state.message}</span>
    </p>
  );
}
