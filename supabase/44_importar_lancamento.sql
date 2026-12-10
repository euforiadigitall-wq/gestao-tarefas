-- 44: importar um lançamento inteiro de uma planilha (lançamento, entregáveis com esteira e tarefas simples). Rodar depois do 43. Pode rodar de novo.
-- Tudo acontece em uma transação só: se qualquer parte falhar, nada é gravado.
-- p_confirmar = false é a PRÉVIA: executa tudo de verdade (por isso acusa papel sem responsável, prazo que não cabe etc.)
-- e no fim desfaz, devolvendo o resultado dentro de uma exceção "PREVIA:{json}". O app lê isso e mostra a conferência.
-- Só admin.

create or replace function gestao.importar_lancamento(p_payload jsonb, p_confirmar boolean default false)
returns jsonb
language plpgsql security definer set search_path = gestao, public as $$
declare
  l jsonb := p_payload -> 'lancamento';
  e jsonb;
  t jsonb;
  v_cli uuid := (l ->> 'cliente_id')::uuid;
  v_lanc uuid;
  v_area uuid;
  v_tarefa uuid;
  v_ult uuid;
  v_dias int;
  v_outras int;
  v_prazo date;
  v_final date;
  v_cartoes jsonb := '[]'::jsonb;
  v_n_tarefas int := 0;
  v_res jsonb;
begin
  if not gestao.e_admin() then
    raise exception 'apenas admin';
  end if;
  if v_cli is null then
    raise exception 'cliente nao informado';
  end if;

  v_lanc := gestao.criar_lancamento(
    v_cli, l ->> 'nome', l ->> 'codigo', l ->> 'cor',
    nullif(l ->> 'data_inicio', '')::date, nullif(l ->> 'data_abertura', '')::date, nullif(l ->> 'data_fechamento', '')::date,
    array(select jsonb_array_elements_text(l -> 'etapas')),
    coalesce((l ->> 'promocao')::boolean, false),
    coalesce(l -> 'equipe', '{}'::jsonb)
  );
  select id into v_area from gestao.areas where codigo = 'lancamentos';
  perform set_config('gestao.interno', '1', true);

  for e in select * from jsonb_array_elements(coalesce(p_payload -> 'entregaveis', '[]'::jsonb)) loop
    v_tarefa := gestao.criar_entregavel(
      v_lanc, (e ->> 'etapa')::gestao.etapa_lancamento, (e ->> 'tipo')::gestao.tipo_entregavel,
      (e ->> 'quantidade')::int, e ->> 'rotulo', (e ->> 'modelo_id')::uuid, e ->> 'titulo',
      coalesce(e -> 'responsaveis', '{}'::jsonb)
    );
    if nullif(e ->> 'notas', '') is not null then
      update gestao.tarefas set notas = left(e ->> 'notas', 2000) where id = v_tarefa;
    end if;

    v_prazo := nullif(e ->> 'prazo', '')::date;
    if v_prazo is not null then
      -- prazo final = entrega da última etapa: o que sobra depois das outras vai para ela (mesma regra das reuniões)
      select count(*) into v_dias from generate_series(current_date + 1, v_prazo, interval '1 day') d
       where extract(isodow from d) < 6;
      select id into v_ult from gestao.tarefa_etapas where tarefa_id = v_tarefa order by ordem desc limit 1;
      select coalesce(sum(sla_dias_uteis), 0) into v_outras from gestao.tarefa_etapas where tarefa_id = v_tarefa and id <> v_ult;
      update gestao.tarefa_etapas set sla_dias_uteis = greatest(1, v_dias - v_outras) where id = v_ult;
      perform gestao._recalcular_prazos(v_tarefa);
    end if;

    select max(prazo_previsto) into v_final from gestao.tarefa_etapas where tarefa_id = v_tarefa;
    v_cartoes := v_cartoes || jsonb_build_array(jsonb_build_object(
      'titulo', e ->> 'titulo',
      'etapa', e ->> 'etapa',
      'peca', (select nome from gestao.modelos_peca where id = (e ->> 'modelo_id')::uuid),
      'quem', (select string_agg(te.nome || ': ' || coalesce(pe.apelido, pe.nome, 'sem responsável'), ' · ' order by te.ordem)
                 from gestao.tarefa_etapas te left join gestao.pessoas pe on pe.id = te.responsavel_id
                where te.tarefa_id = v_tarefa),
      'prazo_pedido', v_prazo,
      'prazo_final', v_final
    ));
  end loop;

  for t in select * from jsonb_array_elements(coalesce(p_payload -> 'tarefas', '[]'::jsonb)) loop
    insert into gestao.tarefas (titulo, responsavel_id, prazo, horario, notas, status, cliente_id, area_id, criado_por)
    values (t ->> 'titulo', (t ->> 'responsavel_id')::uuid, nullif(t ->> 'prazo', '')::date, nullif(t ->> 'horario', '')::time,
            nullif(left(t ->> 'notas', 2000), ''), 'a_fazer', v_cli, v_area, auth.uid())
    returning id into v_tarefa;
    insert into gestao.tarefa_lancamentos (tarefa_id, lancamento_id) values (v_tarefa, v_lanc);
    v_n_tarefas := v_n_tarefas + 1;
  end loop;

  v_res := jsonb_build_object(
    'lancamento_id', v_lanc,
    'cartoes', v_cartoes,
    'tarefas', v_n_tarefas,
    'checklist', (select count(*) from gestao.lancamento_checklist where lancamento_id = v_lanc)
  );

  if not p_confirmar then
    raise exception 'PREVIA:%', v_res::text;
  end if;
  return v_res;
end;
$$;

revoke execute on function gestao.importar_lancamento(jsonb, boolean) from public, anon;
grant execute on function gestao.importar_lancamento(jsonb, boolean) to authenticated;

-- Conferência: a função existe
select proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'gestao' and proname = 'importar_lancamento';
