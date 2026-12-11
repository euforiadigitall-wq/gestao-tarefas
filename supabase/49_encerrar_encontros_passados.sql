-- 49: peça "Preparar Encontro" (tipo Encontro Arco) não pode sobreviver ao encontro.
-- 1) A data do encontro vem das notas da peça ("Encontro em DD/MM às HHhMM" ou "Reunião de diagnóstico em DD/MM"),
--    que a rotina "Arco e Página · Rascunhos e decks" grava ao criar a peça.
-- 2) Prazo fixo pelo encontro (dias úteis): Gerar esqueleto 3 dias antes, Revisar esqueleto 2 dias antes,
--    Gerar deck na véspera, Revisar deck no dia do encontro. Antes, cada avanço recalculava os prazos a partir
--    de hoje e a revisão do deck escorregava para depois do encontro.
-- 3) Encerramento: quando o dia do encontro termina (dia seguinte em Brasília), as etapas abertas são concluídas
--    sozinhas, com um comentário "Gestão" na peça. Roda todo dia às 00h05 de Brasília (pg_cron).
-- Peça sem data nas notas (ex.: Encontro 1 criado pelo onboarding) não é alterada.
-- Rodar depois do 48. Pode rodar de novo.
--
-- Passo a passo:
--   1) Rode este arquivo inteiro no SQL Editor (ele também recalcula os prazos das peças abertas).
--   2) Rode:  select gestao.encerrar_encontros_passados(false);   -> só lista o que seria encerrado, não altera nada.
--   3) Conferiu a lista? Rode:  select gestao.encerrar_encontros_passados(true);  -> encerra de fato.

-- Data do encontro lida das notas. O ano é o da criação da peça (vira o ano seguinte se a data ficou muito para trás).
create or replace function gestao._data_do_encontro(p_notas text, p_criado timestamptz) returns date
language plpgsql stable as $$
declare
  m text[];
  v_base date := (p_criado at time zone 'America/Sao_Paulo')::date;
  v_data date;
begin
  m := regexp_match(coalesce(p_notas, ''), '(?:Encontro|Reunião de diagnóstico|Reuniao de diagnostico) em (\d{1,2})/(\d{1,2})', 'i');
  if m is null then return null; end if;
  begin
    v_data := make_date(extract(year from v_base)::int, m[2]::int, m[1]::int);
  exception when others then
    return null;
  end;
  if v_data < v_base - 60 then
    v_data := (v_data + interval '1 year')::date;
  end if;
  return v_data;
end;
$$;

-- Volta n dias úteis (só segunda a sexta).
create or replace function gestao._menos_dias_uteis(d date, n int) returns date
language plpgsql immutable as $$
declare
  r date := d;
  k int := 0;
begin
  while k < n loop
    r := r - 1;
    if extract(isodow from r) < 6 then
      k := k + 1;
    end if;
  end loop;
  return r;
end;
$$;

-- Igual à versão do 01. Para peça Encontro Arco, as etapas abertas ganham o prazo fixo: a última vence no dia do encontro, a anterior 1 dia útil antes, e assim por diante.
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
    select id, sla_dias_uteis from gestao.tarefa_etapas
    where tarefa_id = p_tarefa and ordem >= v_atual and concluida_em is null
    order by ordem
  loop
    v_fim := gestao.add_dias_uteis(v_inicio, r.sla_dias_uteis);
    update gestao.tarefa_etapas set prazo_previsto = v_fim where id = r.id;
    v_inicio := v_fim;
  end loop;

  select gestao._data_do_encontro(t.notas, t.criado_em) into v_enc
  from gestao.tarefas t
  join gestao.modelos_peca mp on mp.id = t.modelo_id
  where t.id = p_tarefa and mp.nome = 'Encontro Arco';
  if v_enc is not null then
    select max(ordem) into v_ult from gestao.tarefa_etapas where tarefa_id = p_tarefa;
    update gestao.tarefa_etapas
    set prazo_previsto = gestao._menos_dias_uteis(v_enc, v_ult - ordem)
    where tarefa_id = p_tarefa and concluida_em is null and ordem >= v_atual;
  end if;

  update gestao.tarefas
  set prazo = (select max(prazo_previsto) from gestao.tarefa_etapas where tarefa_id = p_tarefa)
  where id = p_tarefa;
end;
$$;

-- Encerra as peças Encontro Arco abertas cujo encontro já passou (data do encontro < hoje, em Brasília).
-- p_executar = false: só devolve a lista. true: encerra e devolve a lista.
create or replace function gestao.encerrar_encontros_passados(p_executar boolean default false) returns jsonb
language plpgsql security definer set search_path = gestao, public as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  r record;
  v_lista jsonb := '[]'::jsonb;
begin
  perform set_config('gestao.interno', '1', true);
  for r in
    select t.id, t.titulo, t.etapa_atual, gestao._data_do_encontro(t.notas, t.criado_em) as encontro
    from gestao.tarefas t
    join gestao.modelos_peca mp on mp.id = t.modelo_id
    where mp.nome = 'Encontro Arco'
      and t.status <> 'concluida'
      and t.arquivada_em is null
  loop
    if r.encontro is null or r.encontro >= v_hoje then
      continue;
    end if;
    v_lista := v_lista || jsonb_build_array(jsonb_build_object('titulo', r.titulo, 'encontro', r.encontro));
    if p_executar then
      update gestao.tarefa_etapas set concluida_em = now() where tarefa_id = r.id and concluida_em is null;
      update gestao.tarefas
      set status = 'concluida', concluida_em = now(), estado_atual = 'Encontro realizado'
      where id = r.id;
      insert into gestao.comentarios (tarefa_id, autor_id, automacao, texto)
      values (r.id, null, 'Gestão',
        'O encontro de ' || to_char(r.encontro, 'DD/MM') || ' já aconteceu. Peça encerrada automaticamente.');
      insert into gestao.historico (tarefa_id, quem, acao, de_etapa)
      values (r.id, null, 'concluiu', r.etapa_atual);
    end if;
  end loop;
  return v_lista;
end;
$$;

revoke execute on function gestao.encerrar_encontros_passados(boolean) from public, anon, authenticated;
revoke execute on function gestao._data_do_encontro(text, timestamptz) from public, anon, authenticated;

-- Aplica o calendário novo nas peças Encontro Arco que já estão abertas (as que têm data do encontro nas notas).
do $$
declare r record;
begin
  perform set_config('gestao.interno', '1', true);
  for r in
    select t.id from gestao.tarefas t
    join gestao.modelos_peca mp on mp.id = t.modelo_id
    where mp.nome = 'Encontro Arco' and t.status <> 'concluida' and t.arquivada_em is null and t.etapa_atual is not null
  loop
    perform gestao._recalcular_prazos(r.id);
  end loop;
end $$;

-- Agenda todo dia às 00h05 de Brasília (03h05 UTC). Se o pg_cron não puder ser ligado, avisa e segue: o resto vale.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule(jobid) from cron.job where jobname = 'gestao-encerrar-encontros';
  perform cron.schedule('gestao-encerrar-encontros', '5 3 * * *', 'select gestao.encerrar_encontros_passados(true)');
exception when others then
  raise notice 'pg_cron nao foi ligado (%). Ligue em Database > Extensions e rode este bloco de novo.', sqlerrm;
end $$;
