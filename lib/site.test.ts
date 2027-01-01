import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

const siteUrl = async (value: string) => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", value);
  vi.resetModules();
  return (await import("@/lib/site")).SITE_URL;
};

describe("SITE_URL", () => {
  it("usa a variável, sem barra no final", async () => {
    expect(await siteUrl("https://exemplo.test/")).toBe("https://exemplo.test");
  });

  it("com a variável vazia, vale o endereço padrão", async () => {
    expect(await siteUrl("")).toBe("https://fiinance1.vercel.app");
  });
});
