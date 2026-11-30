import { describe, expect, it } from "vitest";
import { SAVE_CONFLICT_MESSAGES, SAVED, saveConflictMessage } from "@/lib/data/save-result";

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
  });

  it("ignora um conflito desconhecido", () => {
    expect(saveConflictMessage({ ok: false, conflict: "outro" })).toBeNull();
  });
});
