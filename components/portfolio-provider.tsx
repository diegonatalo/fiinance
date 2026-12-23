"use client";

import { useCallback, useState, type ReactNode } from "react";
import { AccountContext, RenameAccountContext, type Account } from "@/hooks/use-account";
import { usePortfolio, type Persistence } from "@/hooks/use-portfolio";
import { PortfolioContext } from "@/hooks/use-portfolio-context";
import * as actions from "@/lib/data/actions";
import type { AppData } from "@/types/fii";

/** As ações presas à conta da tela: com outra conta logada, o servidor recusa. */
const persistenceFor = (owner: string): Persistence => ({
  addAsset: (asset) => actions.addAsset(owner, asset),
  updateAsset: (asset, seen) => actions.updateAsset(owner, asset, seen),
  removeAsset: (id) => actions.removeAsset(owner, id),
  restoreAsset: (asset) => actions.restoreAsset(owner, asset),
});

type PortfolioProviderProps = {
  initialData: AppData;
  account: Account;
  children: ReactNode;
};

/** A carteira chega do servidor já carregada; daqui em diante, cada mudança vai para o banco. */
export const PortfolioProvider = ({ initialData, account: initialAccount, children }: PortfolioProviderProps) => {
  // congelada junto com a carteira, que também só lê os dados iniciais uma vez; só o nome
  // muda, quando a pessoa o corrige em Conta
  const [account, setAccount] = useState(initialAccount);
  const rename = useCallback((name: string) => setAccount((current) => ({ ...current, name })), []);
  const [persistence] = useState(() => persistenceFor(account.id));
  const portfolio = usePortfolio(initialData, persistence);
  return (
    <AccountContext value={account}>
      <RenameAccountContext value={rename}>
        <PortfolioContext value={portfolio}>{children}</PortfolioContext>
      </RenameAccountContext>
    </AccountContext>
  );
};
