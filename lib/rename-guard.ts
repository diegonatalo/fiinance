import "server-only";
import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";

/**
 * Corrigir o nome confere a conta da tela, como excluir a conta (lib/auth-guard.ts, igual em
 * todos os projetos): uma aba antiga não muda o nome de quem entrou depois neste navegador.
 */
export const renameGuard = (accountHeader: string) =>
  ({
    id: "rename-guard",
    hooks: {
      before: [
        {
          matcher: (ctx) => ctx.path === "/update-user",
          handler: createAuthMiddleware(async (ctx) => {
            const session = await getSessionFromCtx(ctx);
            // sem sessão, o próprio Better Auth recusa
            if (session && session.user.id !== ctx.headers?.get(accountHeader)) {
              throw new APIError("CONFLICT", { code: "ACCOUNT_CHANGED", message: "Account changed" });
            }
          }),
        },
      ],
    },
  }) satisfies BetterAuthPlugin;
