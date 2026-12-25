import { describe, expect, it } from "vitest";
import { SAVE_CONFLICT_MESSAGES, SAVE_WAIT_MESSAGES, SAVED, saveWait, tickerTakenMessage } from "@/lib/data/save-result";

describe("saveWait", () => {
  it("não espera quando salvou ou quando a recusa é definitiva", () => {
    expect(saveWait(SAVED)).toBeNull();
    expect(saveWait({ ok: false, conflict: "changed", current: {} })).toBeNull();
    for (const conflict of Object.keys(SAVE_CONFLICT_MESSAGES)) expect(saveWait({ ok: false, conflict })).toBeNull();
  });

  it("espera o que passa com o tempo", () => {
    expect(saveWait({ ok: false, conflict: "busy" })).toBe("busy");
    expect(saveWait({ ok: false, conflict: "signed-out" })).toBe("signed-out");
  });

  it("o que não é uma resposta da ação nunca conta como salvo", () => {
    for (const result of [undefined, null, "<html>", {}, { ok: false }, { ok: false, conflict: "outro" }]) {
      expect(saveWait(result)).toBe("network");
    }
  });
});

describe("mensagens", () => {
  it("dizem o que fazer em cada caso", () => {
    expect(SAVE_CONFLICT_MESSAGES.limit).toContain("limite de 200 fundos");
    expect(SAVE_WAIT_MESSAGES.busy).toContain("espere um minuto");
    expect(tickerTakenMessage("KNRI11")).toMatch(/^KNRI11 já está na sua carteira/);
  });
});
