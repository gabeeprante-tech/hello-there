export function MiningPill({
  idea,
  offers,
  done = false,
  onOpen,
  onDismiss,
}: {
  idea: string;
  offers: number;
  done?: boolean;
  onOpen: () => void;
  onDismiss?: () => void;
}) {
  const title = idea.trim() || "sua busca";
  const label = done
    ? `Mineração concluída · ${offers} ${offers === 1 ? "oferta" : "ofertas"}`
    : `Minerando "${title}"${offers > 0 ? ` · ${offers} ${offers === 1 ? "oferta" : "ofertas"}` : ""}`;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-4 md:justify-end md:px-8">
      <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-[#121218]/90 py-1.5 pl-3 pr-1.5 shadow-2xl backdrop-blur-md">
        <button
          type="button"
          onClick={onOpen}
          className="flex min-w-0 items-center gap-2 text-left text-sm text-fg"
        >
          <span
            aria-hidden="true"
            className={
              done
                ? "size-2 shrink-0 rounded-full bg-accent"
                : "size-2 shrink-0 animate-pulse rounded-full bg-accent"
            }
          />
          <span className="max-w-[16rem] truncate sm:max-w-[22rem]">{label}</span>
        </button>
        {done && onDismiss && (
          <button
            type="button"
            aria-label="Dispensar aviso"
            onClick={onDismiss}
            className="grid size-8 shrink-0 place-items-center rounded-full text-fg-secondary hover:bg-white/5 hover:text-fg"
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}
