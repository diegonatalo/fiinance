import { useSearchParams } from "@/hooks/use-search-params";
import { safeRedirect } from "@/lib/auth-form";
import { RETURN_PARAM } from "@/lib/paths";

/**
 * A página do app para onde ir depois de entrar (`?de=`), para os links entre as telas de conta
 * a levarem adiante. Só caminhos do app; sem o parâmetro (e antes de hidratar), o painel.
 */
export const useReturnTo = (): string => safeRedirect(useSearchParams()?.get(RETURN_PARAM));
