import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { formatBRL } from "@/lib/format";
import type { Asset } from "@/types/fii";
import { AveragePriceCalc } from "./average-price-calculator";
import { CalculatorsPage } from "./calculators-page";
import { MagicNumberCalc } from "./magic-number-calculator";
import { ToastProvider } from "./toast-provider";
import { usePortfolio, type Persistence } from "@/hooks/use-portfolio";
import { PortfolioContext } from "@/hooks/use-portfolio-context";
import { SAVED } from "@/lib/data/save-result";

const field = (label: string) => screen.getByLabelText(new RegExp(`^${label}`));

// O Testing Library troca o espaço não separável do texto da tela por espaço comum.
const brl = (n: number) => formatBRL(n).replace(/\s/g, " ");

const hglg: Asset = {
  id: "a",
  ticker: "HGLG11",
  type: "tijolo",
  segment: "logístico",
  risk: null,
  shares: 10,
  averagePrice: 10,
  lastDividend: 1,
  rating: 5,
};

describe("AveragePriceCalc", () => {
  it("sem carteira, pede a posição e mostra o novo preço médio caindo", async () => {
    render(<AveragePriceCalc assets={[]} onRecord={() => true} />);
    expect(screen.getByText(/Preencha sua posição atual e a compra/)).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await userEvent.type(field("Cotas atuais"), "10");
    await userEvent.type(field("Preço médio atual"), "10");
    await userEvent.type(field("Cotas compradas"), "10");
    await userEvent.type(field("Preço por cota"), "8");
    expect(screen.getByText(brl(9))).toBeInTheDocument();
    expect(screen.getByText(/▼ cai/)).toBeInTheDocument();
    expect(screen.getByText("20")).toBeInTheDocument();
    // o resumo vai para a região de status, que já estava na tela antes do resultado
    expect(screen.getByRole("status")).toHaveTextContent(`Novo preço médio: ${brl(9)}, cai ${brl(1)}.`);
    // posição digitada não é um fundo da carteira: não dá para registrar
    expect(screen.queryByRole("button", { name: /Aplicar esta compra/ })).toBeNull();
  });

  it("começa pelo primeiro fundo da carteira e permite aplicar a compra", async () => {
    const onRecord = vi.fn(() => true);
    render(<AveragePriceCalc assets={[hglg]} onRecord={onRecord} />);
    expect(field("Fundo")).toHaveValue("a");
    expect(screen.queryByLabelText(/^Cotas atuais/)).toBeNull();
    expect(field("Preço por cota")).toHaveValue("");
    await userEvent.type(field("Cotas compradas"), "10");
    await userEvent.type(field("Preço por cota"), "12");
    expect(screen.getByText(/▲ sobe/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Aplicar esta compra/ }));
    expect(onRecord).toHaveBeenCalledWith(hglg, 10, 12);
  });

  it("mostra o novo preço médio com as 4 casas que vão para o fundo", async () => {
    render(<AveragePriceCalc assets={[{ ...hglg, shares: 10_000, averagePrice: 9.3 }]} onRecord={() => true} />);
    await userEvent.type(field("Cotas compradas"), "5.000");
    await userEvent.type(field("Preço por cota"), "9,41");
    expect(screen.getByText("R$ 9,3367")).toBeInTheDocument();
    expect(screen.getByText(brl(140_050))).toBeInTheDocument();
  });

  it("não deixa aplicar uma compra que passa do limite de cotas e explica por quê", async () => {
    const onRecord = vi.fn(() => true);
    render(<AveragePriceCalc assets={[{ ...hglg, shares: 9_999_995 }]} onRecord={onRecord} />);
    await userEvent.type(field("Cotas compradas"), "10");
    await userEvent.type(field("Preço por cota"), "12");
    expect(screen.queryByRole("button", { name: /Aplicar esta compra/ })).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(/acima do limite de 10\.000\.000/);
    expect(onRecord).not.toHaveBeenCalled();
  });

  it("num fundo antigo com o cadastro incompleto, explica o que falta em vez de culpar os valores", async () => {
    const paper: Asset = { ...hglg, ticker: "MXRF11", type: "papel", segment: null };
    const { rerender } = render(<AveragePriceCalc assets={[paper]} onRecord={() => true} />);
    await userEvent.type(field("Cotas compradas"), "5");
    await userEvent.type(field("Preço por cota"), "10");
    expect(screen.queryByRole("button", { name: /Aplicar esta compra/ })).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Não dá para aplicar esta compra ao fundo. Falta o perfil de risco no cadastro de MXRF11: edite o fundo em Carteira e volte aqui.",
    );
    // sem o preço médio não há nem o que calcular
    rerender(<AveragePriceCalc assets={[{ ...hglg, averagePrice: 0 }]} onRecord={() => true} />);
    expect(screen.getByText(/^Falta o preço médio no cadastro de HGLG11/)).toBeInTheDocument();
  });

  it.each(["-3", "1,5", "abc"])("compra de %s cotas mostra o erro no campo e nenhum resultado (FIN-15)", async (text) => {
    render(<AveragePriceCalc assets={[hglg]} onRecord={() => true} />);
    await userEvent.type(field("Preço por cota"), "12");
    await userEvent.type(field("Cotas compradas"), text);
    expect(field("Cotas compradas")).toHaveAccessibleDescription("Use um número inteiro");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.getByText(/Preencha a compra/)).toBeInTheDocument();
  });

  it("cotas atuais inválidas mostram o erro; em branco valem zero", async () => {
    render(<AveragePriceCalc assets={[]} onRecord={() => true} />);
    await userEvent.type(field("Preço médio atual"), "10");
    await userEvent.type(field("Cotas compradas"), "10");
    await userEvent.type(field("Preço por cota"), "8");
    expect(screen.getByRole("status")).toHaveTextContent(`Novo preço médio: ${brl(8)}`);
    await userEvent.type(field("Cotas atuais"), "-5");
    expect(field("Cotas atuais")).toHaveAccessibleDescription("Use um número inteiro");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("serve para a primeira compra: num fundo sem cotas e numa posição digitada", async () => {
    const onRecord = vi.fn(() => true);
    const empty = { ...hglg, id: "b", ticker: "VISC11", shares: 0, averagePrice: 0 };
    render(<AveragePriceCalc assets={[empty, hglg]} onRecord={onRecord} />);
    // quem já tem cotas continua vindo primeiro
    expect(field("Fundo")).toHaveValue("a");
    await userEvent.selectOptions(field("Fundo"), "VISC11 · sem cotas");
    await userEvent.type(field("Cotas compradas"), "5");
    await userEvent.type(field("Preço por cota"), "R$ 10,00");
    expect(screen.getByRole("status")).toHaveTextContent(`Novo preço médio: ${brl(10)}, na primeira compra.`);
    expect(screen.queryByText("Hoje")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /Aplicar esta compra/ }));
    expect(onRecord).toHaveBeenCalledWith(empty, 5, 10);

    await userEvent.selectOptions(field("Fundo"), "Outra posição (digitar)");
    await userEvent.type(field("Cotas atuais"), "0");
    await userEvent.type(field("Cotas compradas"), "4");
    await userEvent.type(field("Preço por cota"), "8");
    expect(screen.getByText("primeira compra")).toBeInTheDocument();
  });

  it("comprar pelo preço médio atual não muda nada, e a tela diz isso", async () => {
    render(<AveragePriceCalc assets={[{ ...hglg, shares: 100 }]} onRecord={() => true} />);
    await userEvent.type(field("Cotas compradas"), "10");
    await userEvent.type(field("Preço por cota"), "10");
    expect(screen.getByText("não muda")).toBeInTheDocument();
    expect(screen.queryByText(/[▲▼]/)).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(`Novo preço médio: ${brl(10)}, não muda.`);
  });

  it("variação de menos de um centavo aparece com 4 casas, e não como R$ 0,00", async () => {
    render(<AveragePriceCalc assets={[{ ...hglg, shares: 1000 }]} onRecord={() => true} />);
    await userEvent.type(field("Cotas compradas"), "1");
    await userEvent.type(field("Preço por cota"), "12");
    // (1.000 × 10 + 12) ÷ 1.001 = 10,0020
    expect(screen.getByText(/▲ sobe R\$ 0,002 · \+0,02%/)).toBeInTheDocument();
  });

  it("não arredonda o preço da compra: pede no máximo 2 casas (FIN-15)", async () => {
    render(<AveragePriceCalc assets={[hglg]} onRecord={() => true} />);
    await userEvent.type(field("Cotas compradas"), "10");
    await userEvent.type(field("Preço por cota"), "9,305");
    expect(field("Preço por cota")).toHaveAccessibleDescription("Use no máximo 2 casas decimais");
    expect(screen.queryByRole("button", { name: /Aplicar esta compra/ })).toBeNull();
    expect(screen.getByText(/Preencha a compra/)).toBeInTheDocument();
  });
});

describe("o fundo escolhido sai da carteira enquanto a calculadora continua montada", () => {
  const knri: Asset = { ...hglg, id: "b", ticker: "KNRI11", shares: 20, averagePrice: 50, lastDividend: 0.5 };

  it("preço médio: volta ao primeiro fundo, com o botão de aplicar, e não ao modo de digitar", async () => {
    const { rerender } = render(<AveragePriceCalc assets={[hglg, knri]} onRecord={() => true} />);
    await userEvent.selectOptions(field("Fundo"), "b");
    await userEvent.type(field("Cotas compradas"), "10");
    await userEvent.type(field("Preço por cota"), "12");
    rerender(<AveragePriceCalc assets={[hglg]} onRecord={() => true} />);
    expect(field("Fundo")).toHaveValue("a");
    expect(screen.queryByLabelText(/^Cotas atuais/)).toBeNull();
    expect(screen.getByRole("button", { name: /Aplicar esta compra/ })).toBeInTheDocument();
    // "Desfazer" a exclusão traz de volta a escolha
    rerender(<AveragePriceCalc assets={[hglg, knri]} onRecord={() => true} />);
    expect(field("Fundo")).toHaveValue("b");
  });

  it("número mágico: também quando as cotas são zeradas, e sem levar o provento digitado para outro fundo", async () => {
    const { rerender } = render(<MagicNumberCalc assets={[hglg, knri]} />);
    await userEvent.selectOptions(field("Fundo"), "b");
    await userEvent.clear(field("Provento por cota"));
    await userEvent.type(field("Provento por cota"), "0,70");
    rerender(<MagicNumberCalc assets={[hglg, { ...knri, shares: 0 }]} />);
    expect(field("Fundo")).toHaveValue("a");
    expect(screen.queryByLabelText(/^Cotas que você já possui/)).toBeNull();
    expect(field("Provento por cota")).toHaveValue("1");
  });

  it("quem escolheu digitar continua digitando", async () => {
    const { rerender } = render(<AveragePriceCalc assets={[hglg, knri]} onRecord={() => true} />);
    await userEvent.selectOptions(field("Fundo"), "Outra posição (digitar)");
    rerender(<AveragePriceCalc assets={[hglg]} onRecord={() => true} />);
    expect(screen.getByLabelText(/^Cotas atuais/)).toBeInTheDocument();
  });
});

describe("CalculatorsPage: aplicar a compra", () => {
  const Page = ({ persistence }: { persistence: Persistence }) => (
    <ToastProvider>
      <PortfolioContext value={usePortfolio({ assets: [{ ...hglg, shares: 100 }] }, persistence)}>
        <CalculatorsPage />
      </PortfolioContext>
    </ToastProvider>
  );
  const setup = async () => {
    const save = vi.fn(async () => SAVED);
    const updateAsset = vi.fn<Persistence["updateAsset"]>(async () => SAVED);
    render(<Page persistence={{ addAsset: save, updateAsset, removeAsset: save, restoreAsset: save }} />);
    await userEvent.type(field("Cotas compradas"), "10");
    await userEvent.type(field("Preço por cota"), "12");
    return updateAsset;
  };

  it("o duplo clique aplica uma compra só, limpa os campos e leva o foco ao \"Desfazer\"", async () => {
    const updateAsset = await setup();
    await userEvent.dblClick(screen.getByRole("button", { name: /Aplicar esta compra/ }));
    expect(updateAsset).toHaveBeenCalledOnce();
    // 100 × 10,00 + 10 × 12,00 = 1.120 ÷ 110
    expect(updateAsset.mock.calls[0][0]).toMatchObject({ shares: 110, averagePrice: 10.1818 });
    expect(field("Cotas compradas")).toHaveValue("");
    expect(field("Preço por cota")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Desfazer" })).toHaveFocus();
  });

  it("desfazer devolve as cotas e o preço médio de antes, e o foco volta ao campo", async () => {
    const updateAsset = await setup();
    await userEvent.click(screen.getByRole("button", { name: /Aplicar esta compra/ }));
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(() => expect(updateAsset).toHaveBeenCalledTimes(2));
    expect(updateAsset.mock.calls[1][0]).toEqual({ ...hglg, shares: 100 });
    expect(screen.getAllByText(/HGLG11 · 100 cotas a/)[0]).toBeInTheDocument();
    await waitFor(() => expect(field("Cotas compradas")).toHaveFocus());
  });
});

describe("MagicNumberCalc", () => {
  it("sem carteira, calcula quantas cotas faltam e quanto custa", async () => {
    render(<MagicNumberCalc assets={[]} />);
    await userEvent.type(field("Provento por cota"), "1");
    await userEvent.type(field("Preço da cota"), "100");
    await userEvent.type(field("Cotas que você já possui"), "40");
    expect(screen.getByText("100")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "40");
    expect(screen.getByText("60 cotas")).toBeInTheDocument();
    expect(screen.getByText(brl(6000))).toBeInTheDocument();
  });

  it("não calcula sobre um valor arredondado: explica as casas a mais e o zero (FIN-15)", async () => {
    render(<MagicNumberCalc assets={[]} />);
    await userEvent.type(field("Provento por cota"), "0,12345");
    await userEvent.type(field("Preço da cota"), "9,305");
    expect(field("Provento por cota")).toHaveAccessibleDescription("Use no máximo 4 casas decimais");
    expect(field("Preço da cota")).toHaveAccessibleDescription("Use no máximo 2 casas decimais");
    expect(screen.queryByRole("progressbar")).toBeNull();

    await userEvent.clear(field("Provento por cota"));
    await userEvent.type(field("Provento por cota"), "0");
    expect(field("Provento por cota")).toHaveAccessibleDescription("Informe um valor maior que zero");
  });

  it.each(["-5", "1,5", "abc"])("com %s nas cotas, mostra o erro e nenhum resultado", async (text) => {
    render(<MagicNumberCalc assets={[]} />);
    await userEvent.type(field("Provento por cota"), "1");
    await userEvent.type(field("Preço da cota"), "100");
    // em branco vale zero
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
    await userEvent.type(field("Cotas que você já possui"), text);
    expect(field("Cotas que você já possui")).toHaveAccessibleDescription("Use um número inteiro");
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("recusa \"1.100\" como provento em vez de ler mil e cem (FIN-14)", async () => {
    render(<MagicNumberCalc assets={[]} />);
    await userEvent.type(field("Provento por cota"), "1.100");
    await userEvent.type(field("Preço da cota"), "110");
    expect(field("Provento por cota")).toHaveAccessibleDescription("Use vírgula para decimais (ex.: 1,10)");
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("avisa quando a meta já foi atingida", async () => {
    render(<MagicNumberCalc assets={[]} />);
    await userEvent.type(field("Provento por cota"), "1");
    await userEvent.type(field("Preço da cota"), "10");
    await userEvent.type(field("Cotas que você já possui"), "15");
    expect(screen.getByText(/Meta atingida:/)).toBeInTheDocument();
    // o resultado também vai para a região de status, lida pelo leitor de tela
    expect(screen.getByRole("status")).toHaveTextContent("Número mágico: 10 cotas. Meta atingida.");
  });

  it("com um fundo, usa o último rendimento e as cotas da carteira", async () => {
    render(<MagicNumberCalc assets={[hglg]} />);
    expect(field("Provento por cota")).toHaveValue("1");
    expect(screen.getByText("último rendimento cadastrado")).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Cotas que você já possui/)).toBeNull();
    await userEvent.type(field("Preço da cota"), "160,50");
    // 160,50 ÷ 1 = 161 cotas; tem 10
    expect(screen.getByText("161")).toBeInTheDocument();
    expect(screen.getByText("151 cotas")).toBeInTheDocument();
  });
});
