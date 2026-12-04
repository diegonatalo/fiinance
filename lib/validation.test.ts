import { describe, expect, it } from "vitest";
import { LIMITS, TICKER_REGEX, toCents, toHundredthCents } from "@/lib/validation";

describe("TICKER_REGEX", () => {
  it.each(["MXRF11", "HGLG11", "XPLG11B"])("aceita %s", (ticker) => {
    expect(TICKER_REGEX.test(ticker)).toBe(true);
  });

  it.each(["mxrf11", "MXRF1", "MXRF111", "MXR11", "1234AB"])("recusa %s", (ticker) => {
    expect(TICKER_REGEX.test(ticker)).toBe(false);
  });
});

describe("toCents", () => {
  it("converte reais com até 2 casas", () => {
    expect(toCents(9.82, LIMITS.priceCents)).toBe(982);
    expect(toCents(0.1 + 0.2, LIMITS.priceCents)).toBe(30);
  });

  it("aceita zero", () => {
    expect(toCents(0, LIMITS.priceCents)).toBe(0);
  });

  it.each([-1, 1.234, Number.NaN, "10", 2_000_000])("recusa %s", (value) => {
    expect(toCents(value, LIMITS.priceCents)).toBeNull();
  });
});

describe("toHundredthCents", () => {
  it("aceita até 4 casas", () => {
    expect(toHundredthCents(0.0825, LIMITS.dividendHundredthCents)).toBe(825);
    expect(toHundredthCents(1.1, LIMITS.dividendHundredthCents)).toBe(11_000);
  });

  it.each([0.00001, -0.1, Number.NaN])("recusa %s", (value) => {
    expect(toHundredthCents(value, LIMITS.dividendHundredthCents)).toBeNull();
  });
});
