-- 39: Agenda e Hoje não mostram as tarefas das sócias (Iza e Isa) para quem não é sócia. Rodar depois do 38.
-- Regra (decidida pela Iza em 01/12/2026):
--   * As sócias veem tudo.
--   * Os demais não veem, na Agenda e no Hoje, tarefa de sócia, a não ser que sejam responsáveis (principal,
--     co-responsáveis ou de uma etapa) ou tenham criado a tarefa.
--   * Só vale para a Agenda e o Hoje. Quadro, busca e demais telas continuam como estão.
--   * Ninguém perde a possibilidade de criar tarefa para uma sócia: nenhuma política de escrita muda aqui.
-- Tarefa "de sócia" = a responsável principal, uma co-responsável ou a responsável de uma etapa em aberto é sócia.
-- Esta função só devolve, dentre os ids recebidos, os que a pessoa logada pode ver nessas duas telas.

create or replace function gestao.visiveis_no_dia(p_ids uuid[]) returns setof uuid
language sql stable security definer set search_path = gestao, public as $$
  select t.id
  from gestao.tarefas t
  where t.id = any (p_ids)
    and gestao.ativa()
    and (
      gestao.e_socia()
      or t.responsavel_id = auth.uid()
      or t.criado_por = auth.uid()
      or exists (select 1 from gestao.tarefa_responsaveis r where r.tarefa_id = t.id and r.pessoa_id = auth.uid())
      or exists (select 1 from gestao.tarefa_etapas e where e.tarefa_id = t.id and e.responsavel_id = auth.uid())
      or not (
        exists (select 1 from gestao.pessoas s where s.socia and s.id = t.responsavel_id)
        or exists (select 1 from gestao.tarefa_responsaveis r join gestao.pessoas s on s.id = r.pessoa_id and s.socia
                   where r.tarefa_id = t.id)
        or exists (select 1 from gestao.tarefa_etapas e join gestao.pessoas s on s.id = e.responsavel_id and s.socia
                   where e.tarefa_id = t.id and e.concluida_em is null)
      )
    );
$$;
revoke execute on function gestao.visiveis_no_dia(uuid[]) from public, anon;
grant execute on function gestao.visiveis_no_dia(uuid[]) to authenticated;

-- O dia dessa pessoa está oculto para quem está logado? (para os itens de checklist de lançamento, que não são tarefas)
create or replace function gestao.dia_oculto(p_pessoa uuid) returns boolean
language sql stable security definer set search_path = gestao, public as $$
  select p_pessoa is distinct from auth.uid()
     and not gestao.e_socia()
     and exists (select 1 from gestao.pessoas s where s.id = p_pessoa and s.socia);
$$;
revoke execute on function gestao.dia_oculto(uuid) from public, anon;
grant execute on function gestao.dia_oculto(uuid) to authenticated;

-- Conferência: sócias cadastradas e quantas tarefas abertas ficam ocultas para quem não é sócia
select 'socias' as o_que, nome as quem, apelido as detalhe from gestao.pessoas where socia
union all
select 'tarefas abertas de sócia', count(*)::text, null
from gestao.tarefas t
where t.status <> 'concluida' and t.arquivada_em is null
  and (exists (select 1 from gestao.pessoas s where s.socia and s.id = t.responsavel_id)
       or exists (select 1 from gestao.tarefa_responsaveis r join gestao.pessoas s on s.id = r.pessoa_id and s.socia where r.tarefa_id = t.id));
