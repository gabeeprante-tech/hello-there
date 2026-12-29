import { useEffect, useRef, useState } from "react";

export function AccountMenu({
  email,
  onPlans,
  onSignOut,
}: {
  email: string | null;
  onPlans: () => void;
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const initial = (email?.trim()[0] ?? "M").toUpperCase();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={root}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Conta"
        onClick={() => setOpen((value) => !value)}
        className="grid size-10 place-items-center rounded-full bg-surface-3 text-sm font-medium text-fg"
      >
        {initial}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+8px)] z-40 w-64 rounded-xl border border-hairline bg-[#141416] p-2 shadow-card"
        >
          <p className="truncate px-3 py-2 text-sm text-fg-secondary">{email || "Conta"}</p>
          <button
            type="button"
            role="menuitem"
            className="flex h-11 w-full items-center rounded-lg px-3 text-left text-sm text-fg hover:bg-surface-2"
            onClick={() => {
              setOpen(false);
              onPlans();
            }}
          >
            Tokens e Planos
          </button>
          <button
            type="button"
            role="menuitem"
            className="flex h-11 w-full items-center rounded-lg px-3 text-left text-sm text-fg hover:bg-surface-2"
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
          >
            Sair
          </button>
        </div>
      )}
    </div>
  );
}
