"use client";

import { useState, type FormEvent } from "react";
import { DownloadSimpleIcon, SignOutIcon } from "@phosphor-icons/react";
import { InstallCard } from "@/components/install-app";
import { PageHeader } from "@/components/page-header";
import { ThemePicker } from "@/components/theme-picker";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useAccount, useRenameAccount } from "@/hooks/use-account";
import { usePortfolioContext } from "@/hooks/use-portfolio-context";
import { useTheme } from "@/hooks/use-theme";
import { useToast } from "@/hooks/use-toast";
import { exportFileName, nameError } from "@/lib/account-data";
import { authClient } from "@/lib/auth-client";
import { ACCOUNT_HEADER, NAME_MAX, deleteErrorMessage } from "@/lib/auth-form";
import { exportMyData } from "@/lib/data/actions";
import { THEME_COLORS } from "@/lib/site";
import { THEME_KEY } from "@/lib/storage-keys";

/**
 * Navegação completa de propósito, não `router.push`: descarta a carteira e o
 * cache do roteador, para nada da conta ficar na memória da aba depois de sair.
 */
const leave = () => window.location.assign(new URL("/", window.location.origin));

/** Baixa um JSON pelo navegador, sem passar por outro endereço. */
const download = (name: string, data: unknown) => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
};

/** Corrigir o nome da conta (LGPD, art. 18, III). */
const NameForm = () => {
  const account = useAccount();
  const rename = useRenameAccount();
  const notify = useToast();
  const [name, setName] = useState(account.name);
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const unchanged = name.trim() === account.name;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (saving || unchanged) return;
    const problem = nameError(name);
    setError(problem);
    if (problem) return;
    const clean = name.trim();
    setSaving(true);
    const { error } = await authClient
      .updateUser({ name: clean, fetchOptions: { headers: { [ACCOUNT_HEADER]: account.id } } })
      .catch(() => ({ error: { code: "NETWORK" } }));
    setSaving(false);
    if (error) {
      setError(
        error.code === "ACCOUNT_CHANGED"
          ? "Outra conta entrou neste navegador, e o nome não foi salvo. Recarregue a página para continuar."
          : "Não foi possível salvar o nome. Tente de novo.",
      );
      return;
    }
    setName(clean);
    rename(clean);
    notify("Nome salvo");
  };

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-3">
      <Field label="Seu nome" error={error}>
        <Input value={name} maxLength={NAME_MAX} autoComplete="name" onChange={(e) => setName(e.target.value)} />
      </Field>
      <div>
        <Button type="submit" variant="outline" aria-disabled={saving || unchanged || undefined} className="max-sm:w-full">
          Salvar nome
        </Button>
      </div>
      <p className="text-sm text-muted">Para trocar o e-mail da conta, escreva para o contato da página de Privacidade.</p>
    </form>
  );
};

export const AccountPage = () => {
  const account = useAccount();
  const { flushSaves, discardSaves } = usePortfolioContext();
  const notify = useToast();
  const { choice, setTheme, followSystem } = useTheme(THEME_KEY, THEME_COLORS);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [password, setPassword] = useState("");
  // sair com mudanças que não foram salvas: guarda qual dos dois "Sair" espera a resposta
  const [unsaved, setUnsaved] = useState<{ everywhere: boolean } | null>(null);
  // baixar os dados com mudanças que não foram salvas: o arquivo sai do banco, sem elas
  const [confirmPartial, setConfirmPartial] = useState(false);

  const closeDelete = () => {
    setConfirmDelete(false);
    setPassword("");
  };

  // durante uma operação os botões usam aria-disabled e ignoram o clique: com `disabled`, o foco cairia no <body>
  const downloadData = async (partial = false) => {
    if (pending) return;
    setConfirmPartial(false);
    setPending(true);
    setError(null);
    if (!partial && !(await flushSaves())) {
      setPending(false);
      setConfirmPartial(true);
      return;
    }
    try {
      download(exportFileName(new Date()), await exportMyData(account.id));
      notify(partial ? "Seus dados foram baixados, sem as últimas mudanças" : "Seus dados foram baixados");
    } catch {
      // com mudanças por salvar, recarregar a página as perderia
      setError(
        partial
          ? "Não foi possível baixar seus dados. Confira a conexão e se a sua conta continua aberta neste navegador, e tente de novo."
          : "Não foi possível baixar seus dados. Recarregue a página e tente de novo.",
      );
    } finally {
      setPending(false);
    }
  };

  /**
   * Sai da conta. `everywhere` encerra antes as sessões dos outros aparelhos (um celular
   * perdido, um computador emprestado), que saem na hora: a sessão é conferida no banco a cada pedido.
   */
  const signOut = async (everywhere = false, losing = false) => {
    if (pending) return;
    setUnsaved(null);
    setPending(true);
    setError(null);
    // depois de sair, a mudança que ainda está a caminho não teria mais como ser salva
    if (!losing && !(await flushSaves())) {
      setPending(false);
      setUnsaved({ everywhere });
      return;
    }
    const others = everywhere ? await authClient.revokeOtherSessions().catch(() => ({ error: true })) : { error: null };
    const { error } = others.error ? others : await authClient.signOut().catch(() => ({ error: true }));
    if (error) {
      setPending(false);
      setError("Não foi possível sair. Verifique sua conexão e tente de novo.");
      return;
    }
    discardSaves();
    leave();
  };

  const deleteAccount = async (event: FormEvent) => {
    event.preventDefault();
    const typed = password;
    closeDelete();
    setPending(true);
    setError(null);
    const { error } = await authClient
      .deleteUser({ password: typed, fetchOptions: { headers: { [ACCOUNT_HEADER]: account.id } } })
      .catch(() => ({ error: { code: "NETWORK" } }));
    if (error) {
      setPending(false);
      setError(deleteErrorMessage(error.code));
      return;
    }
    discardSaves();
    leave();
  };

  return (
    <>
      <PageHeader title="Conta" description="Sua carteira fica salva nesta conta, em qualquer aparelho." />

      <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl border border-line bg-raised text-2xl font-semibold"
          >
            {account.name.trim().charAt(0).toUpperCase() || "?"}
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{account.name}</p>
            <p className="truncate text-sm text-muted">{account.email}</p>
          </div>
        </div>
        <NameForm />
        <div className="flex flex-wrap gap-2 *:max-sm:w-full">
          <Button variant="outline" onClick={() => signOut()} aria-disabled={pending || undefined}>
            <SignOutIcon size={18} aria-hidden="true" /> Sair
          </Button>
          <Button variant="outline" onClick={() => signOut(true)} aria-disabled={pending || undefined}>
            <SignOutIcon size={18} aria-hidden="true" /> Sair de todos os aparelhos
          </Button>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Seus dados</CardTitle>
          <p className="text-sm text-muted">
            Um arquivo JSON com o nome, o e-mail e toda a carteira, para guardar ou levar a outro serviço.
          </p>
        </div>
        <div>
          <Button variant="outline" onClick={() => downloadData()} aria-disabled={pending || undefined} className="max-sm:w-full">
            <DownloadSimpleIcon size={18} aria-hidden="true" /> Baixar meus dados
          </Button>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Tema</CardTitle>
          <p className="text-sm text-muted">Sem escolha, o app segue o tema do aparelho.</p>
        </div>
        <ThemePicker choice={choice} onChoose={setTheme} onFollowSystem={followSystem} />
      </Card>

      <InstallCard />

      <Card className="flex flex-col gap-4 border-down/30">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Excluir conta</CardTitle>
          <p className="max-w-2xl text-sm leading-relaxed text-muted">
            A conta e toda a carteira (todos os fundos) são apagadas para sempre. Não dá para desfazer.
          </p>
        </div>
        <div>
          <Button
            variant="outline"
            className="border-down/40 text-down hover:bg-down/10 max-sm:w-full"
            onClick={() => !pending && setConfirmDelete(true)}
            aria-disabled={pending || undefined}
          >
            Excluir conta
          </Button>
        </div>
      </Card>
      </div>

      {error && (
        <p role="alert" className="rounded-[14px] border border-down/40 bg-surface px-4 py-3 text-sm font-medium text-down">
          {error}
        </p>
      )}

      <Modal open={unsaved !== null} title="Sair sem salvar?" onClose={() => setUnsaved(null)}>
        <div className="flex flex-col gap-5">
          <p className="text-sm leading-relaxed text-muted">
            Há mudanças na carteira que ainda não foram salvas, e não deu para salvar agora. Se você sair, elas se perdem.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setUnsaved(null)}>
              Continuar na conta
            </Button>
            <Button onClick={() => signOut(unsaved?.everywhere, true)} className="bg-down text-white">
              Sair sem salvar
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={confirmPartial} title="Baixar sem as últimas mudanças?" onClose={() => setConfirmPartial(false)}>
        <div className="flex flex-col gap-5">
          <p className="text-sm leading-relaxed text-muted">
            Há mudanças na carteira que ainda não foram salvas, e não deu para salvar agora. O arquivo sairia sem elas.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmPartial(false)}>
              Cancelar
            </Button>
            <Button onClick={() => downloadData(true)}>Baixar assim mesmo</Button>
          </div>
        </div>
      </Modal>

      <Modal open={confirmDelete} title="Excluir sua conta?" onClose={closeDelete}>
        <form onSubmit={deleteAccount} className="flex flex-col gap-5">
          <p className="text-sm leading-relaxed text-muted">
            A conta e toda a carteira são apagadas para sempre. Para confirmar, digite sua senha.
          </p>
          <Field label="Sua senha">
            <Input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={closeDelete}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!password} className="bg-down text-white">
              Excluir conta
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};
