"use client";

interface LinkFieldProps {
  value: string;
  label: string;
}

export function LinkField({ value, label }: LinkFieldProps) {
  return (
    <input
      type="text"
      readOnly
      value={value}
      aria-label={label}
      spellCheck={false}
      autoComplete="off"
      onFocus={(event) => event.currentTarget.select()}
      className="tin-field-input truncate"
    />
  );
}
