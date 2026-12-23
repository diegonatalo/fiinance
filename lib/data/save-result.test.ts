import { describe, expect, it } from "vitest";
import { changedAsset, SAVE_CONFLICT_MESSAGES, SAVED, saveConflictMessage } from "@/lib/data/save-result";

describe("saveConflictMessage", () => {
  it("não tem mensagem quando salvou ou a ação não devolve nada", () => {
    expect(saveConflictMessage(SAVED)).toBeNull();
    expect(saveConflictMessage(undefined)).toBeNull();
    expect(saveConflictMessage(null)).toBeNull();
  });

  it("traduz cada conflito para a mensagem da tela", () => {
    expect(saveConflictMessage({ ok: false, conflict: "not-found" })).toBe(SAVE_CONFLICT_MESSAGES["not-found"]);
    expect(saveConflictMessage({ ok: false, conflict: "ticker-taken" })).toBe(
      SAVE_CONFLICT_MESSAGES["ticker-taken"],
    );
    expect(saveConflictMessage({ ok: false, conflict: "limit" })).toBe(SAVE_CONFLICT_MESSAGES.limit);
    expect(SAVE_CONFLICT_MESSAGES.limit).toContain("limite de 200 fundos");
    expect(saveConflictMessage({ ok: false, conflict: "busy" })).toBe(SAVE_CONFLICT_MESSAGES.busy);
    expect(SAVE_CONFLICT_MESSAGES.busy).toContain("Espere um minuto");
  });

  it("ignora um conflito desconhecido", () => {
    expect(saveConflictMessage({ ok: false, conflict: "outro" })).toBeNull();
  });
});

describe("changedAsset", () => {
  it("devolve o fundo salvo só quando a edição foi recusada porque ele mudou", () => {
    const current = { id: "a" };
    expect(changedAsset({ ok: false, conflict: "changed", current })).toBe(current);
    expect(changedAsset({ ok: false, conflict: "not-found" })).toBeNull();
    expect(changedAsset(SAVED)).toBeNull();
    expect(changedAsset(undefined)).toBeNull();
  });
});
