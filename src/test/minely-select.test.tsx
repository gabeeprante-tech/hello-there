import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Flame, Sparkles } from "lucide-react";

import { MinelySelect } from "@/components/product/minely-select";

const OPTIONS = [
  { value: "hot", label: "Mais quentes", icon: Flame },
  { value: "ads", label: "Mais anúncios ativos" },
  { value: "recent", label: "Mais recentes", icon: Sparkles },
] as const;

describe("Minely select", () => {
  it("opens a themed list, selects an option, and closes", () => {
    const onValueChange = vi.fn();
    render(
      <MinelySelect label="Ordenar" value="hot" onValueChange={onValueChange} options={OPTIONS} />,
    );

    const trigger = screen.getByRole("combobox", { name: "Ordenar" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger.className).toContain("focus-visible:ring-white/35");
    expect(document.querySelector("select")).toBeNull();
    expect(trigger.querySelector("svg")).not.toBeNull();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const list = screen.getByRole("listbox");
    expect(list).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Mais quentes" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    fireEvent.click(screen.getByRole("option", { name: "Mais recentes" }));
    expect(onValueChange).toHaveBeenCalledWith("recent");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("moves with the keyboard and closes on Escape", () => {
    const onValueChange = vi.fn();
    render(
      <MinelySelect label="Ordenar" value="hot" onValueChange={onValueChange} options={OPTIONS} />,
    );

    const trigger = screen.getByRole("combobox", { name: "Ordenar" });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });
});
