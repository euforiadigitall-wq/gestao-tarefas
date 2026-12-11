"use server";

import { revalidatePath } from "next/cache";
import { ehData } from "@/lib/datas";
import { supabaseServer } from "@/lib/supabase/server";
import type { TarefaLink, TarefaView } from "@/lib/tipos";

export type Resultado = { erro?: string };

// Arrastar uma tarefa simples para outro dia. A permissão é do banco (RLS): só o responsável ou um admin altera.
// Tarefa com esteira fica de fora: o prazo das etapas é calculado pelo SLA.
export async function moverPrazo(id: string, novaData: string): Promise<Resultado> {
  if (!/^[0-9a-f-]{36}$/i.test(id) || !ehData(novaData)) return { erro: "Não consegui mover. Atualize a página e tente de novo." };
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("tarefas")
    .update({ prazo: novaData })
    .eq("id", id)
    .is("etapa_atual", null)
    .neq("status", "concluida")
    .is("arquivada_em", null)
    .select("id");
  if (error) return { erro: "Não consegui mover. Atualize a página e tente de novo." };
  if (!data || data.length === 0) return { erro: "Só o responsável ou um admin move essa tarefa, e ela não pode estar concluída." };
  for (const p of ["/hoje", "/agenda", "/quadro"]) revalidatePath(p);
  return {};
}

// Abre a tarefa na gaveta da agenda sem recarregar a página: só a tarefa e os links dela. O acesso é conferido pelo banco (RLS).
export async function carregarTarefaGaveta(id: string): Promise<{ t: TarefaView | null; links: TarefaLink[] }> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return { t: null, links: [] };
  const supabase = await supabaseServer();
  const [a, l] = await Promise.all([
    supabase.from("v_tarefas")
      .select("id,titulo,cliente_id,cliente,area,responsavel_id,responsavel,status,etapa_atual,estado_atual,proxima_acao,prazo,prazo_vez,atrasada,bloco,notas,lancamentos,etapas_total,horario,co_responsavel_ids,co_responsaveis")
      .eq("id", id).is("arquivada_em", null).maybeSingle(),
    supabase.from("links").select("id,tarefa_id,titulo,url").eq("tarefa_id", id).order("criado_em"),
  ]);
  return { t: (a.data ?? null) as unknown as TarefaView | null, links: (l.data ?? []) as TarefaLink[] };
}
