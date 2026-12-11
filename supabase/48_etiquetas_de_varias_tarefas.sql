-- 48: etiquetas de lançamento de várias tarefas numa consulta leve. Rodar depois do 47. Pode rodar de novo.
-- Hoje a tela Hoje e a Agenda consultam a view v_tarefas (pesada) só para buscar as etiquetas das tarefas da fila.
-- Esta função devolve só as etiquetas, e só das tarefas que quem chama já enxerga (mesma regra de acesso da tarefa,
-- incluindo a regra de tarefa pessoal). Não muda nenhuma regra de acesso existente.
-- O app tenta esta função primeiro; se ela não existir, continua usando o caminho antigo, então a ordem de publicação não importa.

create or replace function gestao.etiquetas_de_tarefas(p_ids uuid[])
returns table (tarefa_id uuid, etiquetas jsonb)
language sql stable security definer set search_path to 'gestao', 'public' as $$
  select t.id, gestao.etiquetas_tarefa(t.id)
  from gestao.tarefas t
  where t.id = any (p_ids[1:500])
    and gestao.pode_ver_tarefa(t.id)
    and gestao.pode_pessoal(t.id)
    and exists (select 1 from gestao.tarefa_lancamentos tl where tl.tarefa_id = t.id);
$$;

revoke all on function gestao.etiquetas_de_tarefas(uuid[]) from public, anon;
grant execute on function gestao.etiquetas_de_tarefas(uuid[]) to authenticated;
