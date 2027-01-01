import { describe, expect, it } from "vitest";
import { paths, signInPath, withReturn } from "@/lib/paths";

describe("withReturn", () => {
  it("leva a página pedida para outra tela de conta", () => {
    expect(withReturn(paths.signUp, "/app/carteira")).toBe("/cadastro?de=%2Fapp%2Fcarteira");
    expect(withReturn(paths.signUp, paths.home)).toBe(paths.signUp);
  });
});

describe("signInPath", () => {
  it("guarda a página pedida para voltar depois de entrar", () => {
    expect(signInPath("/app/carteira?x=1")).toBe("/entrar?de=%2Fapp%2Fcarteira%3Fx%3D1");
  });

  it("sem página, ou já no painel, vai direto para entrar", () => {
    expect(signInPath()).toBe(paths.signIn);
    expect(signInPath(paths.home)).toBe(paths.signIn);
  });
});
