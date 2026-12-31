// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "@/proxy";

const request = (init: { method?: string; headers?: Record<string, string> } = {}) =>
  proxy(new NextRequest("https://exemplo.test/app/carteira", init));

describe("proxy", () => {
  it("sem o cookie de sessão, manda para o login com o caminho de volta", () => {
    const location = new URL(request().headers.get("location")!);
    expect(location.pathname).toBe("/entrar");
    expect(location.searchParams.get("de")).toBe("/app/carteira");
  });

  it("deixa passar quem tem o cookie", () => {
    expect(request({ headers: { cookie: "better-auth.session_token=x" } }).headers.get("location")).toBeNull();
  });

  it("conta ao app a página pedida, para a sessão vencida também voltar a ela", () => {
    const response = request({ headers: { cookie: "better-auth.session_token=x", "x-requested-path": "https://outro.test" } });
    expect(response.headers.get("x-middleware-request-x-requested-path")).toBe("/app/carteira");
  });

  it("deixa a Server Action responder que a conta saiu, em vez de redirecionar a gravação", () => {
    expect(request({ method: "POST", headers: { "next-action": "abc" } }).headers.get("location")).toBeNull();
  });
});
