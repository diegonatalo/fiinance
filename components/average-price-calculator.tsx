import { useState, type Ref } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { applyBuy, missingFieldMessage, simulateAveragePrice } from "@/lib/average-price";
import { cn } from "@/lib/cn";
import { formatBRL, formatChange, formatNumber, formatPerShare } from "@/lib/format";
import { liveError, livePositiveError, readMoney, readShares } from "@/lib/numbers";
import { AVERAGE_PRICE_RULE, PRICE_RULE } from "@/lib/validation";
import type { Asset } from "@/types/fii";

type AveragePriceCalcProps = {
  assets: Asset[];
  /** soma a compra simulada à posição do fundo; devolve se ela foi aplicada */
  onRecord: (asset: Asset, shares: number, price: number) => boolean;
  /** o campo "Cotas compradas", para quem desfaz a compra devolver o foco a ele */
  sharesRef?: Ref<HTMLInputElement>;
  className?: string;
};

const MANUAL = "";

export const AveragePriceCalc = ({ assets, onRecord, sharesRef, className }: AveragePriceCalcProps) => {
  // null: ainda não escolheu, vale o primeiro fundo da carteira com cotas; o mesmo quando o
  // escolhido saiu da carteira (a tela visitada continua montada enquanto a pessoa o exclui)
  const [picked, setPicked] = useState<string | null>(null);
  const [manualShares, setManualShares] = useState("");
  const [manualPrice, setManualPrice] = useState("");
  const [newShares, setNewShares] = useState("");
  const [newPrice, setNewPrice] = useState("");

  const pickedExists = picked === MANUAL || assets.some((a) => a.id === picked);
  const assetId = (pickedExists ? picked : null) ?? (assets.find((a) => a.shares > 0) ?? assets[0])?.id ?? MANUAL;
  const asset = assets.find((a) => a.id === assetId) ?? null;

  const manualSharesRead = readShares(manualShares);
  // em branco vale zero; com erro, não há resultado
  const currentShares = asset ? asset.shares : (manualSharesRead.error ? NaN : (manualSharesRead.value ?? 0));
  const first = currentShares === 0;
  const manualPriceRead = readMoney(manualPrice, AVERAGE_PRICE_RULE);
  const currentPrice = asset ? asset.averagePrice : (manualPriceRead.value ?? NaN);
  const qtyRead = readShares(newShares);
  const qty = qtyRead.value ?? NaN;
  // uma compra é sempre em centavos; mais casas são recusadas, sem arredondar
  const priceRead = readMoney(newPrice, PRICE_RULE);
  const price = priceRead.value ?? NaN;
  const result = simulateAveragePrice(currentShares, currentPrice, qty, price);
  // nas 4 casas que a tela mostra e o banco guarda
  const change = result ? Math.round(result.variation * 10_000) / 10_000 : 0;
  // menos de um centavo aparece com as 4 casas, e não como "R$ 0,00"
  const amount = Math.abs(change) < 0.005 ? formatPerShare(Math.abs(change)) : formatBRL(Math.abs(change));
  // só um fundo da carteira recebe a compra; `applyBuy` confere cotas inteiras e limites antes de enviar
  const buy = asset && result ? applyBuy(asset, qty, price) : null;
  // resumo lido pelo leitor de tela enquanto se digita (a região fica sempre montada)
  const announcement = result
    ? [
        `Novo preço médio: ${formatPerShare(result.newAveragePrice)}, ${first ? "na primeira compra" : change === 0 ? "não muda" : `${change < 0 ? "cai" : "sobe"} ${amount}`}.`,
        buy && !buy.ok ? `Não dá para aplicar esta compra ao fundo. ${buy.error}` : "",
      ].join(" ").trim()
    : "";

  function record() {
    // com os campos vazios, um segundo clique não aplica a mesma compra de novo
    if (!asset || !onRecord(asset, qty, price)) return;
    setNewShares("");
    setNewPrice("");
  }

  return (
    <Card className={cn("flex flex-col gap-[22px]", className)}>
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-semibold tracking-[-0.02em]">Preço médio</h2>
        <p className="text-sm text-muted">Como fica o seu preço médio depois de uma nova compra.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:gap-4">
        <div className="col-span-2">
          <Field label="Fundo">
            <Select value={assetId} onChange={(e) => setPicked(e.target.value)}>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.ticker} · {a.shares > 0 ? `${formatNumber(a.shares)} cotas a ${formatPerShare(a.averagePrice)}` : "sem cotas"}
                </option>
              ))}
              <option value={MANUAL}>Outra posição (digitar)</option>
            </Select>
          </Field>
        </div>
        {!asset && (
          <>
            <Field label="Cotas atuais" error={liveError(manualShares, manualSharesRead)}>
              <Input inputMode="numeric" value={manualShares} onChange={(e) => setManualShares(e.target.value)} placeholder="0" />
            </Field>
            <Field label="Preço médio atual" error={first ? liveError(manualPrice, manualPriceRead) : livePositiveError(manualPrice, manualPriceRead)}>
              <Input inputMode="decimal" value={manualPrice} onChange={(e) => setManualPrice(e.target.value)} placeholder="R$ 0,00" />
            </Field>
          </>
        )}
        <Field label="Cotas compradas" error={livePositiveError(newShares, qtyRead)}>
          <Input ref={sharesRef} inputMode="numeric" value={newShares} onChange={(e) => setNewShares(e.target.value)} placeholder="0" />
        </Field>
        <Field label="Preço por cota" error={livePositiveError(newPrice, priceRead)}>
          <Input inputMode="decimal" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="R$ 0,00" />
        </Field>
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div className="flex flex-col gap-[18px] rounded-2xl border border-line bg-bg p-5 tabular-nums md:p-6">
        {!result ? (
          <p className="py-6 text-center text-sm text-muted">
            {asset && asset.shares > 0 && asset.averagePrice <= 0
              ? missingFieldMessage(asset, "o preço médio")
              : asset ? "Preencha a compra para ver o novo preço médio." : "Preencha sua posição atual e a compra para ver o novo preço médio."}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
              {!first && (
                <>
                  <div className="flex flex-col gap-1">
                    <span className="text-[13px] text-muted">Hoje</span>
                    <span className="text-2xl font-medium text-muted line-through decoration-track">{formatPerShare(currentPrice)}</span>
                  </div>
                  <span className="mb-1.5 text-faint" aria-hidden="true">→</span>
                </>
              )}
              <div className="flex flex-col gap-1">
                <span className="text-[13px] text-muted">Depois da compra</span>
                <span className="text-[38px] leading-none font-semibold tracking-[-0.04em] md:text-[40px]">
                  {formatPerShare(result.newAveragePrice)}
                </span>
              </div>
              <span
                className={cn(
                  "inline-flex h-8 items-center self-center rounded-full px-3 text-[13px] font-medium md:ml-auto",
                  change === 0 ? "bg-raised text-fg-soft" : change < 0 ? "bg-up/12 text-up" : "bg-brick/12 text-brick-strong",
                )}
              >
                {first ? "primeira compra" : change === 0 ? "não muda" : `${change < 0 ? "▼ cai" : "▲ sobe"} ${amount} · ${formatChange(result.variationPct)}`}
              </span>
            </div>
            <dl className="grid grid-cols-3 gap-3 border-t border-hairline pt-4">
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-muted">Total de cotas</dt>
                <dd className="text-base font-semibold">{formatNumber(result.totalShares)}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-muted">Aporte</dt>
                <dd className="text-base font-semibold">{formatBRL(result.contribution)}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-muted">Total investido</dt>
                <dd className="text-base font-semibold">{formatBRL(result.newTotalInvested)}</dd>
              </div>
            </dl>
            {asset && buy?.ok && (
              <Button variant="outline" onClick={record}>
                Aplicar esta compra ao fundo
              </Button>
            )}
            {buy && !buy.ok && (
              <p className="text-sm text-down">
                Não dá para aplicar esta compra ao fundo. {buy.error}
              </p>
            )}
          </>
        )}
      </div>
    </Card>
  );
};
