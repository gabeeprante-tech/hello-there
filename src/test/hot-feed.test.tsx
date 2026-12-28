import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HotFeed } from "@/components/app/hot-feed";

describe("hot feed filters", () => {
  it("keeps mobile filters behind the Filtros button", () => {
    render(<HotFeed offers={[]} loading={false} error={null} />);
    expect(screen.getByRole("button", { name: "Filtros" })).toBeInTheDocument();
    const mobileBar = screen
      .getAllByPlaceholderText("Filtrar ofertas")
      .map((input) => input.closest("div.static"))
      .find((node) => node != null);
    expect(mobileBar).not.toBeNull();
    expect(mobileBar?.className).not.toContain("sticky");
    expect(screen.queryByRole("dialog", { name: "Filtros" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    expect(screen.getByRole("dialog", { name: "Filtros" })).toBeInTheDocument();
    expect(screen.getAllByText("Só com preço verificado").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("dialog", { name: "Filtros" }).querySelectorAll("svg").length,
    ).toBeGreaterThan(3);
    expect(screen.getAllByText("Carrossel").length).toBeGreaterThan(0);
  });
});
