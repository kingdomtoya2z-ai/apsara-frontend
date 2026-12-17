import { cn } from "@/lib/utils";

/** Base white card. Every card in the app uses this shell. */
export function Card({ className, as: As = "div", ...rest }) {
  return <As className={cn("surface", className)} {...rest} />;
}

export function CardBody({ className, ...rest }) {
  return <div className={cn("p-4 sm:p-5", className)} {...rest} />;
}

export function CardHeader({ className, ...rest }) {
  return (
    <div
      className={cn(
        "px-4 sm:px-5 pt-4 sm:pt-5 pb-3 flex items-start justify-between gap-3",
        className,
      )}
      {...rest}
    />
  );
}

export function CardTitle({ className, ...rest }) {
  return (
    <h3
      className={cn("text-[17px] font-bold text-ink-900 leading-tight", className)}
      {...rest}
    />
  );
}

export function CardFooter({ className, ...rest }) {
  return (
    <div
      className={cn(
        "px-4 sm:px-5 pb-4 sm:pb-5 pt-1 flex items-center gap-2",
        className,
      )}
      {...rest}
    />
  );
}

/** Section heading block: eyebrow + h2 + optional description. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
  as: Tag = "h2",
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      {eyebrow ? (
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-700">
          {eyebrow}
        </p>
      ) : null}
      <Tag className="text-[22px] sm:text-[26px] font-extrabold text-ink-900 leading-tight">
        {title}
      </Tag>
      {description ? (
        <p className="mt-2 text-[15px] text-ink-500 leading-relaxed">
          {description}
        </p>
      ) : null}
    </div>
  );
}
