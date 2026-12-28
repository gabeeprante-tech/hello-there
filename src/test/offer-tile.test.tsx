import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { OfferTile } from "@/components/app/offer-tile";
import { tileFromSources } from "@/lib/minely";

const base = tileFromSources(
  {},
  {
    offer_name: "Curso de velas",
    advertiser: "Ateliê Norte",
    niche: "Artesanato",
    ad_copy:
      "Um texto de anúncio longo o bastante para precisar do botão de ver mais no cartão do feed visual.",
    active_ads: 37,
    months_running: 6,
    distinct_searches: 4,
    price_status: "verified",
    verified_price: 197,
    currency: "BRL",
    checkout_platform: "Kiwify",
    landing_url: "https://example.com/vendas",
    example_ad_url: "https://example.com/anuncio",
  },
  "page-1",
);

describe("offer card", () => {
  it("shows the ad preview fallback when there is no creative image", () => {
    render(<OfferTile offer={base} />);
    expect(screen.getByText("Ateliê Norte")).toBeInTheDocument();
    expect(screen.getByText("37 ativos")).toBeInTheDocument();
    expect(screen.getByText("6 meses")).toBeInTheDocument();
    expect(screen.getByText("Abrir criativo na Biblioteca")).toBeInTheDocument();
  });

  it("labels a brand-new offer as Novo", () => {
    render(
      <OfferTile
        offer={tileFromSources(
          {},
          { offer_name: "Curso", advertiser: "Ateliê", months_running: 0 },
          "page-0",
        )}
      />,
    );
    expect(screen.getByText("Novo")).toBeInTheDocument();
    expect(screen.queryByText("0 meses")).not.toBeInTheDocument();
  });

  it("replaces a broken creative with the fallback preview", () => {
    const offer = tileFromSources(
      { creative_thumb_url: "https://cdn.example.com/missing.jpg", creative_type: "video" },
      {
        offer_name: "Curso de velas",
        advertiser: "Ateliê Norte",
        example_ad_url: "https://example.com/anuncio",
      },
      "page-2",
    );
    render(<OfferTile offer={offer} />);
    const image = document.querySelector("img");
    expect(image).not.toBeNull();
    fireEvent.error(image!);
    expect(screen.getByText("Abrir criativo na Biblioteca")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
