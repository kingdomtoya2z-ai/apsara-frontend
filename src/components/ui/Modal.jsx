"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { lockScroll } from "@/lib/scrollLock";

/**
 * Accessible dialog: focus trap on open, Escape to close, scroll lock,
 * and a labelled heading. Used for confirmations and the mobile filter sheet.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  className,
}) {
  const panelRef = useRef(null);
  const restoreRef = useRef(null);
  const releaseScrollRef = useRef(null);

  /*
   * `onClose` is usually an inline arrow at the call site, so it is a new
   * function on every parent render. Holding it in a ref keeps it out of the
   * effect's dependencies - otherwise the whole effect (lock, keydown listener,
   * focus capture and restore) tore down and rebuilt on every render of a
   * dialog that re-renders while open, which is exactly when a scroll lock is
   * most likely to be left behind.
   */
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    restoreRef.current = document.activeElement;
    releaseScrollRef.current = lockScroll();

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll(
        'a[href],button:not([disabled]),textarea,input,select,[tabindex]:not([tabindex="-1"])',
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    const t = setTimeout(() => {
      panelRef.current?.querySelector("[data-autofocus]")?.focus?.();
    }, 30);

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      releaseScrollRef.current?.();
      releaseScrollRef.current = null;
      clearTimeout(t);
      if (restoreRef.current instanceof HTMLElement) restoreRef.current.focus();
    };
    // `open` only. Everything else the effect touches is a ref.
  }, [open]);

  if (!open) return null;

  const widths = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-ink-900/55 backdrop-blur-[2px]"
        tabIndex={-1}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative z-10 w-full bg-white shadow-[var(--shadow-pop)]",
          "rounded-t-[var(--radius-modal)] sm:rounded-[var(--radius-modal)]",
          "max-h-[92vh] sm:max-h-[86vh] overflow-y-auto",
          widths[size] || widths.md,
          className,
        )}
      >
        {(title || onClose) && (
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-hairline bg-white px-5 py-4">
            <div className="min-w-0">
              {title ? (
                <h2 className="text-[17px] font-bold text-ink-900">{title}</h2>
              ) : null}
              {description ? (
                <p className="mt-1 text-[13px] text-ink-500">{description}</p>
              ) : null}
            </div>
            {onClose ? (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mr-1 -mt-1 grid size-8 shrink-0 place-items-center rounded-[8px] text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900"
              >
                <X className="size-4.5" />
              </button>
            ) : null}
          </div>
        )}

        <div className="px-5 py-4">{children}</div>

        {footer ? (
          <div className="sticky bottom-0 flex flex-col-reverse gap-2 border-t border-hairline bg-white px-5 py-4 sm:flex-row sm:justify-end">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Destructive-action confirmation. Wraps Modal with cancel/confirm. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = "Are you sure?",
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  children,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-[10px] border border-hairline px-5 text-sm font-semibold text-ink-700 transition-colors hover:bg-ink-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            data-autofocus
            onClick={async () => {
              await onConfirm?.();
              onClose?.();
            }}
            className={cn(
              "h-11 rounded-[10px] px-5 text-sm font-semibold transition-colors",
              tone === "danger"
                ? "bg-danger text-white hover:bg-red-600"
                : "bg-brand-500 text-ink-900 hover:bg-brand-400",
            )}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      {children ?? (
        <p className="text-[14px] leading-relaxed text-ink-600">
          This action cannot be undone.
        </p>
      )}
    </Modal>
  );
}
