import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type MinelySelectOption<T extends string> = {
  value: T;
  label: string;
  icon?: LucideIcon;
};

export function MinelySelect<T extends string>({
  value,
  onValueChange,
  options,
  label,
  className,
}: {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly MinelySelectOption<T>[];
  label: string;
  className?: string;
}) {
  const SelectedIcon = options.find((option) => option.value === value)?.icon;

  return (
    <SelectPrimitive.Root value={value} onValueChange={(next) => onValueChange(next as T)}>
      <SelectPrimitive.Trigger
        aria-label={label}
        data-minely-select=""
        className={cn(
          "flex h-11 w-full min-w-0 max-w-full items-center justify-between gap-3 rounded-lg border border-hairline bg-surface-1 px-4 text-base text-fg",
          "outline-none transition-colors hover:bg-surface-2",
          "focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
          "group data-[state=open]:border-white/20 data-[state=open]:bg-surface-2",
          "disabled:pointer-events-none disabled:opacity-40",
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {SelectedIcon && <SelectedIcon aria-hidden="true" className="size-4 shrink-0 text-fg" />}
          <span className="truncate">
            <SelectPrimitive.Value />
          </span>
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 text-fg-secondary transition-transform duration-200 group-data-[state=open]:rotate-180"
          />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          data-minely-select-content=""
          className="z-[80] max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-white/10 bg-[#121215] p-1 text-fg shadow-[0_16px_40px_rgba(0,0,0,0.45)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <SelectPrimitive.Viewport className="p-0">
            {options.map((option) => {
              const Icon = option.icon;
              return (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  aria-selected={option.value === value}
                  className="relative flex h-11 cursor-pointer select-none items-center gap-2 rounded-lg py-2 pl-3 pr-9 text-base text-fg outline-none data-[highlighted]:bg-surface-3 data-[state=checked]:bg-surface-2"
                >
                  {Icon && (
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "size-4 shrink-0",
                        option.value === value ? "text-fg" : "text-fg-muted",
                      )}
                    />
                  )}
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="absolute right-3 inline-flex items-center">
                    <Check aria-hidden="true" className="size-4 text-fg" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              );
            })}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
