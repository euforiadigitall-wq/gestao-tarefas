-- 40: Tarefas da Arco na agenda nascem com a Isa como responsável principal e a Iza e a Bia como co-responsáveis.
-- Rodar depois do 39. Decisão da Iza em 01/12/2026.
-- Vale para: (a) tarefa criada a partir de evento da agenda com "Arco" no título (encontro, diagnóstico etc.);
--            (b) peça "[ARCO] Cliente · Preparar Encontro N" (esqueleto e deck), criada pela rotina.
-- Não mexe nas tarefas pós-encontro da Bia ("Atualizar Fast Planning e metas", "Avisar o cliente...").
-- Obs.: numa peça com etapas, o responsável principal acompanha a etapa da vez. Quem fica fixo são os co-responsáveis.

create or replace function gestao._arco_equipe_aplicar(p_tarefa uuid) returns void
language plpgsql security definer set search_path = gestao, public as $$
declare
  v_isa uuid;
  v_iza uuid;
  v_bia uuid;
  v_sil text := current_setting('gestao.silencioso', true);
  v_int text := current_setting('gestao.interno', true);
begin
  select id into v_isa from gestao.pessoas where ativo and lower(apelido) = 'isa' limit 1;
  select id into v_iza from gestao.pessoas where ativo and lower(apelido) = 'iza' limit 1;
  select id into v_bia from gestao.pessoas where ativo and lower(apelido) = 'bia' limit 1;
  if v_isa is null then
    return;
  end if;
  -- sem e-mail de "nova tarefa" e sem a trava de troca de responsável
  perform set_config('gestao.silencioso', '1', true);
  perform set_config('gestao.interno', '1', true);
  update gestao.tarefas set responsavel_id = v_isa where id = p_tarefa and responsavel_id is distinct from v_isa;
  delete from gestao.tarefa_responsaveis where tarefa_id = p_tarefa and pessoa_id = v_isa;
  insert into gestao.tarefa_responsaveis (tarefa_id, pessoa_id)
  select p_tarefa, x from unnest(array[v_iza, v_bia]) x where x is not null and x <> v_isa
  on conflict do nothing;
  perform set_config('gestao.silencioso', coalesce(v_sil, ''), true);
  perform set_config('gestao.interno', coalesce(v_int, ''), true);
end;
$$;
revoke execute on function gestao._arco_equipe_aplicar(uuid) from public, anon, authenticated;

-- (a) Agenda: o fluxo "Agenda ↔ Gestão" chama esta função. Igual à anterior, mais a equipe da Arco no fim.
create or replace function gestao.srv_agenda_criar(
  p_titulo text, p_prazo date, p_horario time, p_emails jsonb, p_evento_id text, p_notas text default null
) returns uuid
language plpgsql security definer set search_path = gestao, public as $$
declare
  v_id uuid;
  v_resp uuid;
begin
  if not gestao.e_servico() then raise exception 'apenas servico'; end if;
  if nullif(trim(p_evento_id), '') is null then raise exception 'falta o id do evento'; end if;
  select id into v_id from gestao.tarefas where agenda_evento_id = p_evento_id;
  if v_id is not null then return v_id; end if;
  select a.pessoa_id into v_resp
  from jsonb_array_elements_text(coalesce(p_emails, '[]'::jsonb)) with ordinality e(email, n)
  join gestao.pessoa_agenda_emails a on a.email = lower(e.email)
  join gestao.pessoas p on p.id = a.pessoa_id and p.ativo
  order by e.n limit 1;
  if v_resp is null then
    select id into v_resp from gestao.pessoas where ativo and lower(apelido) = 'iza' limit 1;
  end if;
  if v_resp is null then raise exception 'nao achei responsavel (cadastre a Iza em pessoas)'; end if;
  perform set_config('gestao.silencioso', '1', true);
  insert into gestao.tarefas (titulo, responsavel_id, prazo, horario, notas, status, agenda_evento_id)
  values (left(trim(p_titulo), 300), v_resp, p_prazo, p_horario, p_notas, 'a_fazer', p_evento_id)
  returning id into v_id;
  if p_titulo ~* '\marco\M' then
    perform gestao._arco_equipe_aplicar(v_id);
  end if;
  return v_id;
end;
$$;

-- (b) Peça "[ARCO] Cliente · Preparar Encontro N": criada pela rotina, sempre com a mesma equipe
create or replace function gestao._trg_arco_peca() returns trigger
language plpgsql security definer set search_path = gestao, public as $$
begin
  perform gestao._arco_equipe_aplicar(new.id);
  return null;
end;
$$;
drop trigger if exists tarefas_arco_peca on gestao.tarefas;
create trigger tarefas_arco_peca after insert on gestao.tarefas
  for each row when (new.titulo ~* '^\s*\[arco\].*preparar encontro')
  execute function gestao._trg_arco_peca();

-- As que já existem e estão abertas
select count(*) as ajustadas from (
  select gestao._arco_equipe_aplicar(t.id)
  from gestao.tarefas t
  where t.status <> 'concluida' and t.arquivada_em is null
    and ((t.agenda_evento_id is not null and t.titulo ~* '\marco\M')
         or t.titulo ~* '^\s*\[arco\].*preparar encontro')
) x;

-- Conferência: título, responsável principal e co-responsáveis
select t.titulo, p.apelido as principal,
       (select string_agg(pp.apelido, ', ' order by pp.apelido)
          from gestao.tarefa_responsaveis r join gestao.pessoas pp on pp.id = r.pessoa_id where r.tarefa_id = t.id) as co_responsaveis
from gestao.tarefas t join gestao.pessoas p on p.id = t.responsavel_id
where t.status <> 'concluida' and t.arquivada_em is null
  and ((t.agenda_evento_id is not null and t.titulo ~* '\marco\M') or t.titulo ~* '^\s*\[arco\].*preparar encontro')
order by t.prazo, t.titulo;
