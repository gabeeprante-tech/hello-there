import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TokenRingButton } from "@/components/app/token-ring";

describe("token ring button", () => {
  it("shows the compact balance and opens plans", () => {
    const onClick = vi.fn();
    render(<TokenRingButton balance={400} capacity={500} onClick={onClick} />);
    const button = screen.getByRole("button", {
      name: "400 de 500 tokens. Abrir Tokens e Planos",
    });
    expect(button).toBeInTheDocument();
    expect(button.querySelector("svg")).not.toBeNull();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
