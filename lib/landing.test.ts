import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FAQ, FEATURES, FUND_TYPES, PHOTOS, SCREENSHOT, SEGMENTS, STEPS } from "@/lib/landing";

describe("landing", () => {
  it("os prints existem em public/ e estão em WebP", () => {
    for (const src of [SCREENSHOT.light, SCREENSHOT.dark]) {
      expect(src).toMatch(/^\/landing\/.+\.webp$/);
      expect(existsSync(path.join(process.cwd(), "public", src)), src).toBe(true);
    }
  });

  it("as fotos existem em public/, estão em WebP e têm texto alternativo", () => {
    for (const photo of Object.values(PHOTOS)) {
      expect(photo.src).toMatch(/^\/landing\/.+\.webp$/);
      expect(existsSync(path.join(process.cwd(), "public", photo.src)), photo.src).toBe(true);
      expect(photo.alt.length).toBeGreaterThan(10);
    }
  });

  it("apresenta os dois tipos e todos os segmentos e perfis do app, menos \"outro\"", () => {
    expect(FUND_TYPES.map((t) => t.type)).toEqual(["tijolo", "papel"]);
    expect(FUND_TYPES[1].text).toContain("High Grade, Middle Risk ou High Yield");
    expect(SEGMENTS.map((s) => s.label)).toContain("Desenvolvimento");
    expect(SEGMENTS.map((s) => s.label)).not.toContain("Outro");
    expect(SEGMENTS.filter((s) => s.type === "papel")).toHaveLength(3);
  });

  it("cita as mesmas empresas da política de privacidade", () => {
    const answer = FAQ.find((f) => f.question === "Onde ficam os meus dados?")?.answer;
    for (const company of ["Neon", "Vercel", "Resend"]) expect(answer).toContain(company);
  });

  it("tem 3 passos, de 3 a 6 recursos e de 3 a 5 perguntas, sem títulos repetidos", () => {
    expect(STEPS).toHaveLength(3);
    expect(FEATURES.length).toBeGreaterThanOrEqual(3);
    expect(FEATURES.length).toBeLessThanOrEqual(6);
    expect(FAQ.length).toBeGreaterThanOrEqual(3);
    expect(FAQ.length).toBeLessThanOrEqual(5);
    for (const titles of [STEPS.map((s) => s.title), FEATURES.map((f) => f.title), FAQ.map((f) => f.question)]) {
      expect(new Set(titles).size).toBe(titles.length);
    }
  });
});
