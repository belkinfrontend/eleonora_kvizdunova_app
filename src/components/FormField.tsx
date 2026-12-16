import { field } from "@/components/manage/styles";

interface FieldProps {
  name: string;
  /** Defaults to the name. */
  id?: string;
  required?: boolean;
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
  id = name,
  required = true,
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
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");
  return (
    <div>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        value={value}
        onChange={onChange && ((event) => onChange(event.target.value))}
        maxLength={maxLength}
        autoCapitalize={type === "password" || name === "username" ? "none" : undefined}
        spellCheck={false}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={field}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-accent">
          {error}
        </p>
      ) : null}
    </div>
  );
}
