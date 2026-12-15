import { useEffect, useRef } from "react";
import { ArrowUp, Square } from "lucide-react";

import { SUGGESTED_NICHES } from "@/config/brand";
import { normalize, slugify } from "@/lib/offers";
import { cn } from "@/lib/utils";

import { Spark } from "./ui";

type ComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  placeholder?: string;
  analyzing?: boolean;
  onStop?: () => void;
  disabled?: boolean;
  showCaret?: boolean;
  readOnly?: boolean;
  forceFocus?: boolean;
  onFocus?: () => void;
  id?: string;
  className?: string;
};

export function Composer({
  value,
  onChange,
  onSubmit,
  placeholder = "Qual nicho você quer minerar hoje?",
  analyzing = false,
  onStop,
  disabled = false,
  showCaret = false,
  readOnly = false,
  forceFocus = false,
  onFocus,
  id,
  className,
}: ComposerProps) {
  const areaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    if (!value) {
      el.style.height = "";
      return;
    }
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, [value]);

  function submit() {
    const text = value.trim();
    if (!text || disabled) return;
    onSubmit(text);
  }

  return (
    <form
      className={cn(
        "composer flex min-h-14 items-center gap-1.5 py-1.5 pl-3 pr-1.5 md:min-h-16 md:pl-4",
        className,
      )}
      data-analyzing={analyzing ? "true" : "false"}
      data-focus={forceFocus ? "true" : undefined}
      onSubmit={(event) => {
        event.preventDefault();
        if (analyzing) onStop?.();
        else submit();
      }}
    >
      <span className="grid size-5 shrink-0 place-items-center text-accent" aria-hidden="true">
        <Spark className="size-5" />
      </span>
      <div className="relative min-w-0 flex-1">
        {showCaret && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center overflow-hidden py-2 text-[17px] leading-normal text-fg md:text-[18px]"
          >
            <span className="truncate">{value}</span>
            <span className="caret" />
          </div>
        )}
        <textarea
          ref={areaRef}
          id={id}
          rows={1}
          value={value}
          readOnly={readOnly}
          disabled={disabled && !analyzing}
          placeholder={placeholder}
          aria-label={placeholder}
          enterKeyHint="search"
          autoComplete="off"
          className={cn(
            "block max-h-24 w-full resize-none bg-transparent py-2 text-[17px] leading-normal text-fg placeholder:text-fg-muted focus:outline-none md:text-[18px]",
            value ? "min-h-10" : "min-h-16 md:min-h-10",
            showCaret && "text-transparent caret-transparent",
          )}
          onFocus={onFocus}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              if (analyzing) onStop?.();
              else submit();
            }
          }}
        />
      </div>
      <button
        type={analyzing ? "button" : "submit"}
        aria-label={analyzing ? "Parar análise" : "Enviar"}
        disabled={!analyzing && (disabled || value.trim() === "")}
        onClick={() => {
          if (analyzing) onStop?.();
        }}
        className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-white transition-opacity disabled:opacity-40"
      >
        {analyzing ? <Square className="size-3.5 fill-current" /> : <ArrowUp className="size-5" />}
      </button>
    </form>
  );
}

export function SuggestionChips({
  active,
  onSelect,
  disabled = false,
  niches = SUGGESTED_NICHES,
  plain = false,
  className,
}: {
  active?: string | null | undefined;
  onSelect: (niche: string) => void;
  disabled?: boolean;
  niches?: readonly string[];
  plain?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("chips-scroll w-full max-w-full", plain && "chips-plain", className)}>
      <div className="chip-row flex w-max gap-2 md:w-full md:flex-wrap md:justify-center">
        {niches.map((niche) => {
          const isActive =
            active != null &&
            (normalize(active) === normalize(niche) || slugify(active) === slugify(niche));
          return (
            <button
              key={niche}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(niche)}
              className={cn(
                "h-10 shrink-0 rounded-full border px-3.5 text-sm transition-colors md:h-9",
                isActive
                  ? "border-accent/70 bg-[color-mix(in_srgb,var(--accent)_22%,var(--surface-1))] text-fg"
                  : "border-hairline bg-surface-1 text-fg-secondary hover:bg-surface-2",
                disabled && "opacity-40",
              )}
            >
              {niche}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function StreamingText({ text, caret = false }: { text: string; caret?: boolean }) {
  return (
    <span>
      {text}
      {caret ? <span className="caret" aria-hidden="true" /> : null}
    </span>
  );
}
