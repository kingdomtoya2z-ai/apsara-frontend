"use client";

import { Toaster as Sonner } from "sonner";

/** App-wide toasts. Sonner is ~3kb and ships no styles by default in App Router. */
export function Toaster() {
  return (
    <Sonner
      position="top-center"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast: "!rounded-[10px] !font-sans !text-[13.5px]",
        },
      }}
    />
  );
}
