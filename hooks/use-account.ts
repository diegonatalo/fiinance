import { createContext, useContext } from "react";

/** A pessoa logada, como aparece no app (nunca a sessão em si). */
export type Account = { id: string; name: string; email: string };

export const AccountContext = createContext<Account | null>(null);

/** Troca o nome mostrado no app depois que o servidor gravou o nome novo. */
export const RenameAccountContext = createContext<((name: string) => void) | null>(null);

export function useAccount(): Account {
  const account = useContext(AccountContext);
  if (!account) throw new Error("useAccount deve ser usado dentro de PortfolioProvider");
  return account;
}

export function useRenameAccount(): (name: string) => void {
  const rename = useContext(RenameAccountContext);
  if (!rename) throw new Error("useRenameAccount deve ser usado dentro de PortfolioProvider");
  return rename;
}
