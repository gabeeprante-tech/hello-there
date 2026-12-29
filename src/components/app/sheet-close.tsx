export function SheetClose({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      aria-label="Fechar"
      onClick={onClose}
      className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full bg-surface-2 text-xl leading-none text-fg"
    >
      <span aria-hidden="true">×</span>
    </button>
  );
}
