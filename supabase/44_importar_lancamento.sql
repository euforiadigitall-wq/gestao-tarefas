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
  v_prim uuid;
  v_dias int;
  v_outras int;
  v_datas date[];
  v_n_etapas int;
  v_ant date;
  v_i int;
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
    v_datas := case when jsonb_typeof(e -> 'datas') = 'array' and jsonb_array_length(e -> 'datas') > 0
                    then array(select jsonb_array_elements_text(e -> 'datas')::date) else null end;
    select count(*) into v_n_etapas from gestao.tarefa_etapas where tarefa_id = v_tarefa;

    if v_datas is not null then
      -- uma data por etapa da peça, em ordem: cada etapa recebe os dias úteis entre a data anterior e a dela (0 se for no mesmo dia)
      if array_length(v_datas, 1) <> v_n_etapas then
        raise exception 'a peça "%" tem % etapas, mas "Datas das etapas" tem % datas', e ->> 'titulo', v_n_etapas, array_length(v_datas, 1);
      end if;
      v_prazo := v_datas[v_n_etapas];
      v_ant := current_date;
      for v_i in 1..v_n_etapas loop
        select count(*) into v_dias from generate_series(v_ant + 1, v_datas[v_i], interval '1 day') d
         where extract(isodow from d) < 6;
        update gestao.tarefa_etapas set sla_dias_uteis = greatest(0, v_dias) where tarefa_id = v_tarefa and ordem = (select ordem from gestao.tarefa_etapas where tarefa_id = v_tarefa order by ordem offset v_i - 1 limit 1);
        v_ant := greatest(v_ant, v_datas[v_i]);
      end loop;
      perform gestao._recalcular_prazos(v_tarefa);
    elsif v_prazo is not null then
      -- só o prazo final: as etapas seguintes ficam com 1 dia útil cada (terminando no prazo) e a folga vai para a PRIMEIRA etapa,
      -- assim a primeira ação vence perto do prazo, e não amanhã
      select count(*) into v_dias from generate_series(current_date + 1, v_prazo, interval '1 day') d
       where extract(isodow from d) < 6;
      select id into v_prim from gestao.tarefa_etapas where tarefa_id = v_tarefa order by ordem limit 1;
      select coalesce(sum(sla_dias_uteis), 0) into v_outras from gestao.tarefa_etapas where tarefa_id = v_tarefa and id <> v_prim;
      update gestao.tarefa_etapas set sla_dias_uteis = greatest(1, v_dias - v_outras) where id = v_prim;
      perform gestao._recalcular_prazos(v_tarefa);
    end if;

    select max(prazo_previsto) into v_final from gestao.tarefa_etapas where tarefa_id = v_tarefa;
    v_cartoes := v_cartoes || jsonb_build_array(jsonb_build_object(
      'titulo', e ->> 'titulo',
      'etapa', e ->> 'etapa',
      'peca', (select nome from gestao.modelos_peca where id = (e ->> 'modelo_id')::uuid),
      'quem', (select string_agg(te.nome || ' ' || coalesce(to_char(te.prazo_previsto, 'DD/MM'), '?') || ': ' || coalesce(pe.apelido, pe.nome, 'sem responsável'), ' · ' order by te.ordem)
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
