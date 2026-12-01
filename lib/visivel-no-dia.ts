import type { SupabaseClient } from "@supabase/supabase-js";

type Cliente = SupabaseClient<any, "gestao", "gestao", any, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

// Agenda e Hoje não mostram tarefa de sócia (Iza e Isa) para quem não é sócia, salvo quando a pessoa participa dela.
// Quem decide é o banco (função gestao.visiveis_no_dia, script 39). Aqui só se aplica a resposta.
// Se a função ainda não existe no banco (script 39 não rodou), a tela segue como antes, sem a regra.
// Qualquer outro erro: não mostra nada, melhor uma tela vazia do que expor a agenda das sócias.
const semFuncao = (e: { code?: string; message?: string }) => e.code === "PGRST202" || e.code === "42883" || /could not find the function/i.test(e.message ?? "");
export async function soVisiveisNoDia<T>(
  supabase: Cliente,
  linhas: T[],
  idDe: (l: T) => string,
  souSocia: boolean,
): Promise<T[]> {
  if (souSocia || linhas.length === 0) return linhas;
  const ids = [...new Set(linhas.map(idDe))];
  const { data, error } = await supabase.rpc("visiveis_no_dia", { p_ids: ids });
  if (error) return semFuncao(error) ? linhas : [];
  const ok = new Set((data ?? []) as string[]);
  return linhas.filter((l) => ok.has(idDe(l)));
}

// O dia dessa pessoa está oculto para quem está logado (usado nos itens de checklist de lançamento).
export async function diaOculto(supabase: Cliente, pessoaId: string, souSocia: boolean): Promise<boolean> {
  if (souSocia) return false;
  const { data, error } = await supabase.rpc("dia_oculto", { p_pessoa: pessoaId });
  return error ? !semFuncao(error) : data === true;
}
