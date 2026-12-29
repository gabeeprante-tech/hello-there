import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(root, "styles.css"), "utf8");

describe("mobile form zoom", () => {
  it("forces 16px fields on small screens and clips horizontal overflow", () => {
    expect(css).toContain("@media (max-width: 767px)");
    expect(css).toMatch(
      /input,\s*textarea,\s*select,\s*\[data-minely-select\]\s*\{\s*font-size:\s*16px\s*!important;/,
    );
    expect(css).toMatch(/html\s*\{[^}]*overflow-x:\s*clip/s);
    expect(css).toMatch(/body\s*\{[^}]*overflow-x:\s*clip/s);
    expect(css).toMatch(/html\s*\{[^}]*max-width:\s*100%/s);
    expect(css).toMatch(/body\s*\{[^}]*max-width:\s*100%/s);
  });

  it("keeps the app search fields at 16px on mobile", () => {
    const feed = readFileSync(join(root, "components/app/hot-feed.tsx"), "utf8");
    const app = readFileSync(join(root, "components/app/app-screen.tsx"), "utf8");
    const inputs = [...feed.matchAll(/<input\b[\s\S]*?className="([^"]*)"/g)];
    expect(inputs.length).toBeGreaterThan(0);
    for (const match of inputs) {
      expect(match[1]).toContain("text-base");
    }
    const select = readFileSync(join(root, "components/product/minely-select.tsx"), "utf8");
    expect(select).toContain("text-base");
    expect(feed).not.toContain("<select");
    expect(app).toContain("text-base");
    expect(feed).toContain("Filtros");
    expect(feed).toContain("min-w-0");
  });
});
