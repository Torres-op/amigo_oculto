"use client";

import { useEffect, useState } from "react";

interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
}

async function copyToClipboard(value: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      return false;
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

export function CopyButton({
  value,
  label = "Copiar",
  className = "tin-btn-secondary",
}: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") {
      return;
    }

    const timeout = setTimeout(() => setStatus("idle"), 2500);

    return () => clearTimeout(timeout);
  }, [status]);

  async function handleCopy() {
    setStatus((await copyToClipboard(value)) ? "copied" : "failed");
  }

  return (
    <button type="button" onClick={handleCopy} className={className}>
      <span aria-live="polite">
        {status === "copied"
          ? "Copiado!"
          : status === "failed"
            ? "Não deu para copiar"
            : label}
      </span>
    </button>
  );
}
