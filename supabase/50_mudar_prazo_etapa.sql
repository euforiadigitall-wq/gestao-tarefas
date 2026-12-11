-- 50: mudar a data de uma peça de esteira.
-- A data é da ETAPA ATUAL (é a que aparece no card e na tela Hoje). As etapas seguintes continuam contando a partir dela.
-- A data escolhida fica guardada em tarefa_etapas.prazo_fixo e vale mesmo quando os prazos são recalculados
-- (avançar, devolver, reabrir). "Voltar ao automático" tira a data fixa.
-- Em peça Encontro Arco (script 49), a data fixa também vence sobre o calendário pelo dia do encontro.
-- Quem muda: responsável da peça ou admin. Não muda peça concluída nem data no passado.
-- Rodar depois do 49. Pode rodar de novo.

alter table gestao.tarefa_etapas add column if not exists prazo_fixo date;

-- Igual à versão do 49, com a data fixa da etapa.
create or replace function gestao._recalcular_prazos(p_tarefa uuid) returns void
language plpgsql security definer set search_path = gestao, public as $$
declare
  v_inicio date := current_date;
  v_fim date;
  v_atual int;
  v_enc date;
  v_ult int;
  r record;
begin
  select etapa_atual into v_atual from gestao.tarefas where id = p_tarefa;
  for r in
    select id, sla_dias_uteis, prazo_fixo from gestao.tarefa_etapas
    where tarefa_id = p_tarefa and ordem >= v_atual and concluida_em is null
    order by ordem
  loop
    if r.prazo_fixo is not null then
      v_fim := r.prazo_fixo;
    else
      v_fim := gestao.add_dias_uteis(v_inicio, r.sla_dias_uteis);
    end if;
    update gestao.tarefa_etapas set prazo_previsto = v_fim where id = r.id;
    v_inicio := greatest(v_fim, v_inicio);
  end loop;

  select gestao._data_do_encontro(t.notas, t.criado_em) into v_enc
  from gestao.tarefas t
  join gestao.modelos_peca mp on mp.id = t.modelo_id
  where t.id = p_tarefa and mp.nome = 'Encontro Arco';
  if v_enc is not null then
    select max(ordem) into v_ult from gestao.tarefa_etapas where tarefa_id = p_tarefa;
    update gestao.tarefa_etapas
    set prazo_previsto = coalesce(prazo_fixo, gestao._menos_dias_uteis(v_enc, v_ult - ordem))
    where tarefa_id = p_tarefa and concluida_em is null and ordem >= v_atual;
  end if;

  update gestao.tarefas
  set prazo = (select max(prazo_previsto) from gestao.tarefa_etapas where tarefa_id = p_tarefa)
  where id = p_tarefa;
end;
$$;

-- p_data nula = voltar ao automático.
create or replace function gestao.mudar_prazo_etapa(p_tarefa uuid, p_data date) returns void
language plpgsql security definer set search_path = gestao, public as $$
declare
  t gestao.tarefas%rowtype;
begin
  if not gestao.ativa() then raise exception 'sem acesso'; end if;
  perform set_config('gestao.interno', '1', true);
  select * into t from gestao.tarefas where id = p_tarefa and arquivada_em is null for update;
  if not found or not gestao.pode_ver_tarefa(t.id) then raise exception 'tarefa nao encontrada'; end if;
  if t.etapa_atual is null then raise exception 'tarefa sem esteira: use o prazo da tarefa'; end if;
  if t.status = 'concluida' then raise exception 'tarefa ja concluida'; end if;
  if not gestao.e_responsavel(t.id) and not gestao.e_admin() then
    raise exception 'apenas responsavel ou admin muda o prazo';
  end if;
  if p_data is not null and p_data < (now() at time zone 'America/Sao_Paulo')::date then
    raise exception 'data no passado';
  end if;
  update gestao.tarefa_etapas set prazo_fixo = p_data where tarefa_id = t.id and ordem = t.etapa_atual;
  perform gestao._recalcular_prazos(t.id);
end;
$$;

revoke execute on function gestao.mudar_prazo_etapa(uuid, date) from public, anon;
grant execute on function gestao.mudar_prazo_etapa(uuid, date) to authenticated;
