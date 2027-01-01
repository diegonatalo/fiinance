import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import { formatBRL, formatNumber, formatPct } from "@/lib/format";
import { calculateMagicNumber } from "@/lib/magic-number";
import { liveError, livePositiveError, readMoney, readShares } from "@/lib/numbers";
import { DIVIDEND_RULE, PRICE_RULE } from "@/lib/validation";
import type { Asset } from "@/types/fii";

type MagicNumberCalcProps = {
  assets: Asset[];
  className?: string;
};

const MANUAL = "";
const toField = (n: number) => String(n).replace(".", ",");

export const MagicNumberCalc = ({ assets, className }: MagicNumberCalcProps) => {
  const held = assets.filter((a) => a.shares > 0);
  // null: ainda não escolheu, vale o primeiro fundo da carteira; o mesmo quando o escolhido
  // saiu da lista (a tela visitada continua montada enquanto a pessoa o exclui ou zera as cotas)
  const [picked, setPicked] = useState<string | null>(null);
  // o provento digitado vale só para o fundo em que foi digitado
  const [typed, setTyped] = useState<{ assetId: string; dividend: string } | null>(null);
  const [price, setPrice] = useState("");
  const [manualShares, setManualShares] = useState("");

  const pickedExists = picked === MANUAL || held.some((a) => a.id === picked);
  const assetId = (pickedExists ? picked : null) ?? held[0]?.id ?? MANUAL;
  const asset = held.find((a) => a.id === assetId) ?? null;
  const last = asset && asset.lastDividend > 0 ? asset.lastDividend : null;
  const typedDividend = typed?.assetId === assetId ? typed.dividend : null;
  const dividend = typedDividend ?? (last ? toField(last) : "");
  const sharesRead = readShares(manualShares);
  // em branco vale zero; com erro, não há resultado
  const currentShares = asset ? asset.shares : sharesRead.error ? null : (sharesRead.value ?? 0);
  const dividendRead = readMoney(dividend, DIVIDEND_RULE);
  const priceRead = readMoney(price, PRICE_RULE);
  const result =
    dividendRead.value !== null && priceRead.value !== null && currentShares !== null
      ? calculateMagicNumber(dividendRead.value, priceRead.value, currentShares)
      : null;

  // resumo lido pelo leitor de tela enquanto se digita (a região fica sempre montada)
  const announcement = !result
    ? ""
    : result.reached
      ? `Número mágico: ${formatNumber(result.magicNumber)} cotas. Meta atingida.`
      : `Número mágico: ${formatNumber(result.magicNumber)} cotas. Faltam ${formatNumber(result.missing)} cotas.`;

  function pick(id: string) {
    setPicked(id);
    setTyped(null);
  }

  return (
    <Card className={cn("flex flex-col gap-[22px]", className)}>
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-semibold tracking-[-0.02em]">Número mágico</h2>
        <p className="text-sm text-muted">Quantas cotas para o provento do mês comprar uma cota nova.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:gap-4">
        <div className="col-span-2">
          <Field label="Fundo">
            <Select value={assetId} onChange={(e) => pick(e.target.value)}>
              {held.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.ticker} · {formatNumber(a.shares)} cotas
                </option>
              ))}
              <option value={MANUAL}>Outro fundo (digitar)</option>
            </Select>
          </Field>
        </div>
        <Field
          label="Provento por cota"
          hint={typedDividend === null && last ? "último rendimento cadastrado" : undefined}
          error={livePositiveError(dividend, dividendRead)}
        >
          <Input inputMode="decimal" value={dividend} onChange={(e) => setTyped({ assetId, dividend: e.target.value })} placeholder="R$ 0,00" />
        </Field>
        <Field label="Preço da cota" error={livePositiveError(price, priceRead)}>
          <Input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="R$ 0,00" />
        </Field>
        {!asset && (
          <div className="col-span-2">
            <Field label="Cotas que você já possui" error={liveError(manualShares, sharesRead)}>
              <Input inputMode="numeric" value={manualShares} onChange={(e) => setManualShares(e.target.value)} placeholder="0" />
            </Field>
          </div>
        )}
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div className="flex flex-col gap-[18px] rounded-2xl border border-line bg-bg p-5 tabular-nums md:p-6">
        {!result ? (
          <p className="py-6 text-center text-sm text-muted">Preencha o provento e o preço da cota para ver o resultado.</p>
        ) : (
          <>
            <div className="flex items-end justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-[13px] text-muted">Número mágico</span>
                <span className="flex items-baseline gap-1.5">
                  <span className="text-[38px] leading-none font-semibold tracking-[-0.04em] md:text-[40px]">
                    {formatNumber(result.magicNumber)}
                  </span>
                  <span className="text-[15px] font-medium text-muted">cotas</span>
                </span>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-[13px] text-muted">Você tem</span>
                <span className="text-2xl font-semibold">{formatNumber(currentShares ?? 0)}</span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <div
                role="progressbar"
                aria-label="Progresso até o número mágico"
                aria-valuenow={Math.round(result.progress)}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2.5 rounded-full bg-hairline"
              >
                <div
                  className={cn("h-2.5 rounded-full", result.reached ? "bg-up" : "bg-paper")}
                  style={{ width: `${result.progress}%` }}
                />
              </div>
              <span className="self-end text-xs text-muted">{formatPct(result.progress)}</span>
            </div>
            <p className="border-t border-hairline pt-4 text-[15px] leading-normal text-fg-soft">
              {result.reached ? (
                <span className="font-medium text-up">Meta atingida: o provento do mês já compra uma cota nova.</span>
              ) : (
                <>
                  Faltam <span className="font-semibold text-fg">{formatNumber(result.missing)} cotas</span>, cerca de{" "}
                  <span className="font-semibold text-fg">{formatBRL(result.missingContribution)}</span> em aportes.
                </>
              )}
            </p>
          </>
        )}
      </div>
    </Card>
  );
};
