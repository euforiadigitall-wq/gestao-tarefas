-- 43: item de reunião pode virar PEÇA COM ESTEIRA. Rodar depois do 42. Pode rodar de novo.
-- O que muda:
--   1) reuniao_itens ganha cliente_id (cliente do item), modelo_id (tipo de peça) e quantidade.
--   2) srv_reuniao_propor lê "cliente", "tipo" (nome do tipo) e "quantidade" de cada item e acha cliente e tipo sem
--      depender de acento ("Marcio" = "Márcio"). Só considera cliente ativo (o duplicado inativo não entra).
--   3) aprovar_reuniao: item com tipo vira UMA PEÇA POR CARD (quantidade 3 = 3 cards, "(1 de 3)", "(2 de 3)"...).
--      O responsável do item assume a primeira etapa; as outras etapas seguem o padrão por função e o que o cliente
--      define em Admin > Papéis. Se faltar alguém numa função, a aprovação inteira é recusada com a mensagem
--      "defina quem faz o papel: ..." e nada é criado. O prazo do item vale para a entrega final da peça.
--      Item sem tipo continua tarefa simples. Item da equipe sem responsável só passa se for peça.
--   4) Cliente do item vale no lugar do cliente da reunião (reunião interna cobre vários clientes).
--   5) Responsável da ata acha a pessoa mesmo com nome mais longo (Raphael acha Rapha, Isabela acha Isa).

create or replace function gestao._sem_acento(t text) returns text
language sql immutable as $$
  select translate(lower(coalesce(t, '')), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc')
$$;

-- Cliente ativo pelo nome (exato ou contido), sem acento. Nulo se não achar.
create or replace function gestao._achar_cliente(p_nome text) returns uuid
language plpgsql stable set search_path = gestao, public as $$
declare v uuid; n text := gestao._sem_acento(trim(coalesce(p_nome, '')));
begin
  if n = '' then return null; end if;
  select id into v from gestao.clientes where ativo and gestao._sem_acento(nome) = n limit 1;
  if v is null then
    select id into v from gestao.clientes where ativo and gestao._sem_acento(nome) like '%' || n || '%' order by length(nome), nome limit 1;
  end if;
  return v;
end;
$$;

alter table gestao.reuniao_itens add column if not exists cliente_id uuid references gestao.clientes (id);
alter table gestao.reuniao_itens add column if not exists modelo_id uuid references gestao.modelos_peca (id);
alter table gestao.reuniao_itens add column if not exists quantidade int not null default 1;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'reuniao_itens_quantidade_ck') then
    alter table gestao.reuniao_itens add constraint reuniao_itens_quantidade_ck check (quantidade between 1 and 100);
  end if;
end $$;

-- A automação grava a reunião e os itens como proposta.
-- p_itens: [{titulo, responsavel, prazo, destino, notas, cliente?, tipo?, quantidade?}]
create or replace function gestao.srv_reuniao_propor(
  p_titulo text, p_data date, p_tipo text, p_origem text, p_cliente text, p_itens jsonb, p_resumo text default null
) returns jsonb
language plpgsql security definer set search_path = gestao, public as $$
declare
  v_id uuid;
  v_cli uuid;
  v_n int := 0;
  it jsonb;
  v_resp uuid;
  v_txt text;
  v_icli uuid;
  v_mod uuid;
  v_qtd int;
  v_dest text;
begin
  if not gestao.e_servico() then raise exception 'apenas servico'; end if;
  if nullif(trim(p_origem), '') is null then raise exception 'falta o id da transcricao (origem)'; end if;
  select id into v_id from gestao.reunioes where origem = p_origem;
  if v_id is not null then return jsonb_build_object('reuniao', v_id, 'ja_existia', true); end if;

  v_cli := gestao._achar_cliente(p_cliente);

  insert into gestao.reunioes (titulo, data, tipo, cliente_id, origem, resumo)
  values (left(trim(p_titulo), 300), p_data, case when p_tipo = 'arco' then 'arco' else 'interna' end, v_cli, trim(p_origem), p_resumo)
  returning id into v_id;

  for it in select * from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) loop
    if nullif(trim(it ->> 'titulo'), '') is null then continue; end if;
    v_txt := nullif(trim(it ->> 'responsavel'), '');
    v_resp := null;
    if v_txt is not null then
      -- apelido igual, primeiro nome igual, ou nome da ata que começa com o primeiro nome daqui (Raphael -> Rapha, Isabela -> Isa)
      select id into v_resp from gestao.pessoas
       where ativo and (lower(coalesce(apelido, '')) = lower(v_txt)
                        or lower(split_part(nome, ' ', 1)) = lower(split_part(v_txt, ' ', 1))
                        or lower(split_part(v_txt, ' ', 1)) like lower(split_part(nome, ' ', 1)) || '%')
       order by (lower(coalesce(apelido, '')) = lower(v_txt)) desc,
                (lower(split_part(nome, ' ', 1)) = lower(split_part(v_txt, ' ', 1))) desc limit 1;
    end if;
    v_dest := case when it ->> 'destino' = 'cliente' then 'cliente' else 'equipe' end;
    v_icli := gestao._achar_cliente(it ->> 'cliente');
    v_mod := null;
    v_qtd := 1;
    if v_dest = 'equipe' and nullif(trim(it ->> 'tipo'), '') is not null then
      select id into v_mod from gestao.modelos_peca
       where ativo and gestao._sem_acento(nome) = gestao._sem_acento(trim(it ->> 'tipo')) limit 1;
      if v_mod is not null then
        v_qtd := least(100, greatest(1, coalesce(nullif(it ->> 'quantidade', '')::numeric, 1)::int));
      end if;
    end if;
    v_n := v_n + 1;
    insert into gestao.reuniao_itens (reuniao_id, titulo, responsavel_id, responsavel_texto, prazo, destino, notas, ordem, cliente_id, modelo_id, quantidade)
    values (v_id, left(trim(it ->> 'titulo'), 300), v_resp, v_txt,
            nullif(it ->> 'prazo', '')::date, v_dest,
            nullif(trim(it ->> 'notas'), ''), v_n, v_icli, v_mod, v_qtd);
  end loop;
  return jsonb_build_object('reuniao', v_id, 'itens', v_n, 'ja_existia', false);
end;
$$;

-- Aprovar: cria as tarefas (simples ou peças) da equipe e marca a reunião como publicada (admin)
create or replace function gestao.aprovar_reuniao(p_reuniao uuid) returns int
language plpgsql security definer set search_path = gestao, public as $$
declare
  r gestao.reunioes%rowtype;
  it gestao.reuniao_itens%rowtype;
  v_tarefa uuid;
  v_primeira uuid;
  v_area uuid;
  v_cli uuid;
  v_area_item uuid;
  v_n int := 0;
  v_papel text;
  v_resp jsonb;
  v_notas text;
  v_dias int;
  v_outras int;
  v_ult uuid;
  i int;
begin
  if not gestao.e_admin() then raise exception 'apenas admin'; end if;
  select * into r from gestao.reunioes where id = p_reuniao for update;
  if not found then raise exception 'reuniao nao encontrada'; end if;
  if r.status <> 'pendente' then raise exception 'reuniao ja publicada ou descartada'; end if;
  if exists (select 1 from gestao.reuniao_itens where reuniao_id = r.id and status = 'proposta' and destino = 'equipe'
               and responsavel_id is null and modelo_id is null) then
    raise exception 'ha item da equipe sem responsavel';
  end if;
  select id into v_area from gestao.areas
   where lower(codigo) = 'projetos' or lower(nome) = 'projeto' or lower(nome) = 'projetos'
   order by (lower(codigo) = 'projetos') desc limit 1;

  for it in select * from gestao.reuniao_itens where reuniao_id = r.id and status = 'proposta' and destino = 'equipe' order by ordem loop
    v_cli := coalesce(it.cliente_id, r.cliente_id);
    v_area_item := case when v_cli is not null then v_area end;
    v_notas := concat_ws(E'\n\n', it.notas, 'Veio da reunião "' || r.titulo || '" de ' || to_char(r.data, 'DD/MM/YYYY') || '.');

    if it.modelo_id is not null then
      -- Peça com esteira: um card por unidade. O responsável do item assume a primeira etapa.
      select papel into v_papel from gestao.modelos_etapa where modelo_id = it.modelo_id order by ordem limit 1;
      v_resp := case when it.responsavel_id is not null and v_papel is not null and v_papel <> 'automacao'
                     then jsonb_build_object(v_papel, it.responsavel_id::text) else '{}'::jsonb end;
      v_primeira := null;
      for i in 1..it.quantidade loop
        v_tarefa := gestao.criar_tarefa_de_modelo(
          case when it.quantidade > 1 then it.titulo || ' (' || i || ' de ' || it.quantidade || ')' else it.titulo end,
          v_cli, it.modelo_id, v_area_item, null, null, v_resp, null);
        perform set_config('gestao.interno', '1', true);
        update gestao.tarefas set notas = left(v_notas, 4800) where id = v_tarefa;
        if it.prazo is not null then
          -- prazo do item = entrega final da peça: o que sobra depois das outras etapas vai para a última
          select count(*) into v_dias from generate_series(current_date + 1, it.prazo, interval '1 day') d
           where extract(isodow from d) < 6;
          select id into v_ult from gestao.tarefa_etapas where tarefa_id = v_tarefa order by ordem desc limit 1;
          select coalesce(sum(sla_dias_uteis), 0) into v_outras from gestao.tarefa_etapas where tarefa_id = v_tarefa and id <> v_ult;
          update gestao.tarefa_etapas set sla_dias_uteis = greatest(1, v_dias - v_outras) where id = v_ult;
          perform gestao._recalcular_prazos(v_tarefa);
        end if;
        if v_primeira is null then v_primeira := v_tarefa; end if;
        v_n := v_n + 1;
      end loop;
      update gestao.reuniao_itens set status = 'publicada', tarefa_id = v_primeira where id = it.id;
    else
      insert into gestao.tarefas (titulo, responsavel_id, prazo, notas, status, cliente_id, area_id, criado_por)
      values (it.titulo, it.responsavel_id, it.prazo, v_notas, 'a_fazer', v_cli, v_area_item, auth.uid())
      returning id into v_tarefa;
      insert into gestao.tarefa_responsaveis (tarefa_id, pessoa_id)
      select v_tarefa, p.id from gestao.pessoas p
       where p.id = any (it.co_responsaveis) and p.ativo and p.id <> it.responsavel_id
      on conflict do nothing;
      update gestao.reuniao_itens set status = 'publicada', tarefa_id = v_tarefa where id = it.id;
      v_n := v_n + 1;
    end if;
  end loop;
  update gestao.reunioes set status = 'publicada', publicada_em = now(), publicada_por = auth.uid() where id = r.id;
  return v_n;
end;
$$;
revoke execute on function gestao.aprovar_reuniao(uuid) from public, anon;
grant execute on function gestao.aprovar_reuniao(uuid) to authenticated;
revoke execute on function gestao._achar_cliente(text) from public, anon;
grant execute on function gestao._achar_cliente(text) to authenticated, service_role;
revoke execute on function gestao.srv_reuniao_propor(text, date, text, text, text, jsonb, text) from public, anon, authenticated;
grant execute on function gestao.srv_reuniao_propor(text, date, text, text, text, jsonb, text) to service_role;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'gestao_n8n') then
    grant execute on function gestao.srv_reuniao_propor(text, date, text, text, text, jsonb, text) to gestao_n8n;
    grant execute on function gestao._achar_cliente(text) to gestao_n8n;
    grant execute on function gestao._sem_acento(text) to gestao_n8n;
  end if;
end $$;

select 'ok' as reuniao_peca,
       (select count(*) from gestao.reuniao_itens where modelo_id is not null) as itens_com_tipo,
       gestao._achar_cliente('Marcio') as acha_marcio_sem_acento;
