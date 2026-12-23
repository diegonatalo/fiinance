import { describe, expect, it } from "vitest";
import { editConflict } from "@/lib/edit-conflict";
import type { Asset } from "@/types/fii";

const seen: Asset = {
  id: "a",
  ticker: "HGLG11",
  type: "tijolo",
  segment: "logístico",
  risk: null,
  shares: 1_000,
  averagePrice: 9.3,
  lastDividend: 0.1,
  rating: 5,
};
const plain = (text: string) => text.replace(/\s/g, " ");

describe("editConflict", () => {
  it("guarda o que a pessoa digitou e o que está salvo, só nos campos que ela mudou", () => {
    const conflict = editConflict(
      seen,
      { ...seen, shares: 1_500, averagePrice: 9.3367 },
      { ...seen, shares: 1_200, rating: 8 },
    );
    expect(conflict?.ticker).toBe("HGLG11");
    expect(conflict?.fields.map((f) => [f.label, plain(f.typed), plain(f.saved)])).toEqual([
      ["Cotas", "1.500", "1.200"],
      ["Preço médio", "R$ 9,3367", "R$ 9,30"],
    ]);
  });

  it("mostra a troca de tipo, com o segmento e o perfil de risco", () => {
    const typed: Asset = { ...seen, type: "papel", segment: null, risk: "High Grade" };
    expect(editConflict(seen, typed, { ...seen, shares: 1 })?.fields).toEqual([
      { label: "Tipo", typed: "papel", saved: "tijolo" },
      { label: "Segmento", typed: "nenhum", saved: "logístico" },
      { label: "Perfil de risco", typed: "High Grade", saved: "nenhum" },
    ]);
  });

  it("não há o que refazer quando o outro aparelho já salvou a mesma mudança", () => {
    expect(editConflict(seen, { ...seen, rating: 9 }, { ...seen, rating: 9, shares: 1 })).toBeNull();
  });
});
