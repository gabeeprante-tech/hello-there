import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HotFeed } from "@/components/app/hot-feed";
import type { HotOffer } from "@/lib/minely";

function offer(
  partial: Partial<HotOffer> & Pick<HotOffer, "page_id" | "offer_name" | "niche">,
): HotOffer {
  return {
    advertiser: "Ateliê Norte",
    landing_url: null,
    verified_price: null,
    price_status: null,
    currency: "BRL",
    checkout_platform: null,
    ad_library_url: null,
    active_ads: 12,
    months_running: 3,
    score: 50,
    times_seen: 1,
    distinct_searches: 1,
    first_seen: null,
    last_seen: null,
    hot_score: 50,
    payload: {},
    updated_at: null,
    ...partial,
  };
}

const offers = [
  offer({
    page_id: "scale",
    offer_name: "Renda extra com IA",
    niche: "Renda extra",
    active_ads: 485,
    verified_price: 197,
    price_status: "verified",
    hot_score: 90,
  }),
  offer({
    page_id: "small",
    offer_name: "Curso de velas",
    niche: "Artesanato",
    active_ads: 8,
    hot_score: 40,
  }),
  offer({
    page_id: "rising",
    offer_name: "Crochê para renda",
    niche: "Crochê",
    active_ads: 140,
    hot_score: 70,
  }),
  offer({
    page_id: "traction",
    offer_name: "Bolos no pote",
    niche: "Confeitaria",
    active_ads: 48,
    hot_score: 55,
  }),
];

describe("hot feed filters", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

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
    expect(screen.getAllByText("Carrossel").length).toBeGreaterThan(0);
  });

  it("shows the market pulse and filters by niche, scale, and saved offers", () => {
    render(<HotFeed offers={offers} loading={false} error={null} />);
    expect(screen.getByText(/4 ofertas escaladas/)).toBeInTheDocument();
    expect(screen.getByText(/681 anúncios ativos/)).toBeInTheDocument();
    expect(screen.getByText(/4 nichos/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Renda extra · 1" }));
    expect(screen.getByText("Renda extra com IA")).toBeInTheDocument();
    expect(screen.queryByText("Curso de velas")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Todos" }));
    fireEvent.click(screen.getByRole("button", { name: "HOT" }));
    expect(screen.getByRole("heading", { name: "Renda extra com IA" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Curso de velas" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Escalando" }));
    expect(screen.getByRole("heading", { name: "Crochê para renda" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Renda extra com IA" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Tração" }));
    expect(screen.getByRole("heading", { name: "Bolos no pote" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Crochê para renda" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Tração" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Salvar oferta" })[0]!);
    fireEvent.click(screen.getByRole("button", { name: /Salvas/ }));
    expect(screen.getByRole("heading", { name: "Renda extra com IA" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Curso de velas" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Crochê para renda" })).not.toBeInTheDocument();
  });

  it("offers the live mining bridge when a feed search finds few offers", () => {
    const onMineQuery = vi.fn();
    render(<HotFeed offers={offers} loading={false} error={null} onMineQuery={onMineQuery} />);
    fireEvent.change(screen.getAllByPlaceholderText("Filtrar ofertas")[0]!, {
      target: { value: "crochê" },
    });
    fireEvent.click(screen.getByRole("button", { name: 'Minerar "crochê" ao vivo →' }));
    expect(onMineQuery).toHaveBeenCalledWith("crochê");
  });

  it("moves the open drawer with the arrow keys", () => {
    render(<HotFeed offers={offers} loading={false} error={null} />);
    fireEvent.click(screen.getByRole("heading", { name: "Renda extra com IA" }));
    expect(screen.getByRole("dialog", { name: "Renda extra com IA" })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    const dialog = screen.getByRole("dialog", { name: "Crochê para renda" });
    expect(within(dialog).getByText("ESCALANDO")).toBeInTheDocument();
    expect(within(dialog).getByText("anúncios ativos")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByRole("dialog", { name: "Renda extra com IA" })).toBeInTheDocument();
  });
});
