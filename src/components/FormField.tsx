import { field } from "@/components/manage/styles";

interface FieldProps {
  name: string;
  label: string;
  type?: "text" | "password";
  /** Makes the field controlled. */
  value?: string;
  onChange?: (value: string) => void;
  maxLength?: number;
  autoComplete: string;
  defaultValue?: string;
  hint?: string;
  error?: string;
}

export function Field({
  name,
  label,
  type = "text",
  autoComplete,
  defaultValue,
  value,
  onChange,
  maxLength,
  hint,
  error,
}: FieldProps) {
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`]
    .filter(Boolean)
    .join(" ");
  return (
    <div>
      <label htmlFor={name} className="font-semibold">
        {label}
      </label>
      {hint ? (
        <p id={`${name}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        value={value}
        onChange={onChange && ((event) => onChange(event.target.value))}
        maxLength={maxLength}
        autoCapitalize={type === "password" || name === "username" ? "none" : undefined}
        spellCheck={false}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={field}
      />
      {error ? (
        <p id={`${name}-error`} className="mt-1 text-accent">
          {error}
        </p>
      ) : null}
    </div>
  );
}
