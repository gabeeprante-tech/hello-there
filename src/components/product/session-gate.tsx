export function SessionGate({ label = "Abrindo o Minely…" }: { label?: string }) {
  return (
    <div className="grid min-h-svh place-items-center bg-bg text-fg-secondary" role="status">
      {label}
    </div>
  );
}
