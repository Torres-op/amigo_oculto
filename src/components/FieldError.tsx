interface FieldErrorProps {
  id: string;
  message?: string;
  variant?: "default" | "tin";
}

export function ErrorIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      className={`shrink-0 ${className}`}
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 7.5v5.5" />
      <path d="M12 16.75h.01" />
    </svg>
  );
}

export function FieldError({
  id,
  message,
  variant = "default",
}: FieldErrorProps) {
  if (!message) {
    return null;
  }

  if (variant === "tin") {
    return (
      <p
        id={id}
        role="alert"
        className="mt-2 flex items-start gap-1.5 text-[0.9375rem] font-semibold text-berry"
      >
        <ErrorIcon className="mt-0.5 size-[1.125rem]" />
        <span>{message}</span>
      </p>
    );
  }

  return (
    <p id={id} role="alert" className="mt-2 text-sm font-medium text-wine">
      {message}
    </p>
  );
}
