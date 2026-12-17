import { cn } from "@/lib/utils";

const BASE =
  "w-full h-11 px-3.5 text-sm bg-white text-ink-900 border border-hairline rounded-[8px] " +
  "placeholder:text-ink-400 transition-colors disabled:bg-ink-50 disabled:text-ink-400 disabled:cursor-not-allowed";

const OK = "border-[var(--color-whatsapp)] focus:border-[var(--color-whatsapp)] focus:shadow-[0_0_0_3px_var(--color-whatsapp-soft)]";

/** Text input. Pass `invalid` to render the error state inline. */
export function Input({
  className,
  invalid,
  ...rest
}) {
  return (
    <input
      className={cn(
        BASE,
        "focus:border-brand-500 focus:shadow-[0_0_0_3px_var(--color-brand-100)] focus:outline-none",
        invalid
          ? "border-danger focus:border-danger focus:shadow-[0_0_0_3px_var(--color-danger-soft)]"
          : "",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  );
}

export function Textarea({ className, invalid, rows = 4, ...rest }) {
  return (
    <textarea
      rows={rows}
      className={cn(
        BASE,
        "h-auto py-2.5 leading-relaxed resize-y",
        "focus:border-brand-500 focus:shadow-[0_0_0_3px_var(--color-brand-100)] focus:outline-none",
        invalid
          ? "border-danger focus:border-danger focus:shadow-[0_0_0_3px_var(--color-danger-soft)]"
          : "",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  );
}

/** Native select, restyled. Options are plain {value,label}. */
export function Select({
  className,
  invalid,
  options = [],
  placeholder = "Select…",
  children,
  ...rest
}) {
  return (
    <select
      className={cn(
        "select-control",
        invalid
          ? "border-danger focus:border-danger focus:shadow-[0_0_0_3px_var(--color-danger-soft)]"
          : "",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...rest}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
      {children}
    </select>
  );
}

export function Label({ className, required, children, hint, ...rest }) {
  return (
    <label
      className={cn(
        "block text-[13px] font-semibold text-ink-700 mb-1.5",
        className,
      )}
      {...rest}
    >
      {children}
      {required ? (
        <span className="text-danger ml-0.5" aria-hidden="true">
          *
        </span>
      ) : null}
      {hint ? (
        <span className="block font-normal text-[12px] text-ink-400 mt-0.5">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

/** Label + control + inline error. Field-level validation, not submit-only. */
export function Field({ label, required, hint, error, htmlFor, children, className }) {
  return (
    <div className={cn("w-full", className)}>
      {label ? (
        <Label required={required} hint={hint} htmlFor={htmlFor}>
          {label}
        </Label>
      ) : null}
      {children}
      {error ? (
        <p
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-[12px] font-medium text-danger"
        >
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

export function Checkbox({ className, label, description, id, ...rest }) {
  const inputId = id || rest.name;
  return (
    <div className="flex items-start gap-2.5">
      <input
        type="checkbox"
        id={inputId}
        className={cn(
          "mt-0.5 size-[18px] shrink-0 rounded-[5px] border border-ink-300 text-brand-500",
          "accent-brand-500 cursor-pointer",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
          className,
        )}
        {...rest}
      />
      {label ? (
        <label
          htmlFor={inputId}
          className="text-[13px] leading-snug text-ink-700 cursor-pointer select-none"
        >
          {label}
          {description ? (
            <span className="block text-[12px] text-ink-400 mt-0.5">
              {description}
            </span>
          ) : null}
        </label>
      ) : null}
    </div>
  );
}

/** Selectable chip. Used for services + quick filters. */
export function Chip({
  active,
  className,
  children,
  as: As = "button",
  ...rest
}) {
  return (
    <As
      className={cn(
        "inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12.5px] font-semibold border transition-colors",
        active
          ? "bg-brand-500 border-brand-500 text-ink-900"
          : "bg-white border-hairline text-ink-600 hover:border-ink-300 hover:text-ink-900",
        className,
      )}
      aria-pressed={As === "button" ? Boolean(active) : undefined}
      {...rest}
    >
      {active ? <span aria-hidden="true">✓</span> : null}
      {children}
    </As>
  );
}

/** iOS-style switch. Pure CSS + a real checkbox for accessibility. */
export function Toggle({ checked, onChange, label, description, id, disabled }) {
  const inputId = id || label;
  return (
    <div className="flex items-center justify-between gap-4">
      {label ? (
        <div className="min-w-0">
          <label
            htmlFor={inputId}
            className="block text-[13.5px] font-semibold text-ink-800 cursor-pointer"
          >
            {label}
          </label>
          {description ? (
            <p className="text-[12px] text-ink-500 mt-0.5">{description}</p>
          ) : null}
        </div>
      ) : null}
      <button
        type="button"
        role="switch"
        id={inputId}
        aria-checked={Boolean(checked)}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={cn(
          "relative shrink-0 h-6 w-11 rounded-full transition-colors",
          checked ? "bg-whatsapp" : "bg-ink-200",
          disabled && "opacity-50 cursor-not-allowed",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform",
            checked && "translate-x-5",
          )}
        />
      </button>
    </div>
  );
}
