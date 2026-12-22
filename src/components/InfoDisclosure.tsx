"use client";

import { useId, useState, type ReactNode } from "react";
import { Info } from "lucide-react";

export function InfoDisclosure({ children, description, label }: {
  children: ReactNode;
  description?: string | null;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1">
        {children}
        {description && (
          <button
            type="button"
            aria-label={label}
            aria-expanded={open}
            aria-controls={id}
            title={label}
            onClick={() => setOpen((value) => !value)}
            className="inline-flex size-8 shrink-0 items-center justify-center text-zinc-600 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Info className="size-3.5" strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}
      </div>
      {description && (
        <p id={id} hidden={!open} className="mt-2 max-w-lg whitespace-pre-line text-sm font-normal leading-7 text-zinc-700">
          {description}
        </p>
      )}
    </div>
  );
}
