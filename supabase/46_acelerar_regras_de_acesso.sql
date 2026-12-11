-- 46: acelerar as regras de acesso (RLS) sem mudar quem vê o quê. Rodar depois do 45. Pode rodar de novo.
-- O que muda: chamadas que não dependem da linha (é admin? está ativo? é sócia?) passam a ser calculadas UMA vez por consulta,
-- em vez de uma vez por linha. Para admin, as tabelas filhas da tarefa deixam de checar a tarefa linha por linha.
-- Segurança: o script tira uma "foto" do que cada pessoa enxerga em todas as tabelas do schema antes e depois.
-- Se qualquer pessoa passar a ver algo diferente, o script falha e o banco desfaz tudo (nada fica gravado).

do $$
declare
  r record;
  v_antes jsonb;
  v_depois jsonb;
begin
  create or replace function pg_temp.snap() returns jsonb language plpgsql as $f$
  declare
    p record;
    t record;
    h text;
    res jsonb := '{}'::jsonb;
  begin
    for p in select id from gestao.pessoas order by id loop
      perform set_config('request.jwt.claims', json_build_object('sub', p.id, 'role', 'authenticated')::text, true);
      execute 'set local role authenticated';
      for t in
        select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'gestao' and c.relkind = 'r' and c.relrowsecurity order by 1
      loop
        begin
          execute format('select md5(coalesce(string_agg(x::text, %L order by x::text), %L)) from gestao.%I x', ',', '', t.relname) into h;
        exception when others then
          h := 'sem acesso';
        end;
        res := res || jsonb_build_object(p.id::text || '/' || t.relname, h);
      end loop;
      execute 'reset role';
    end loop;
    return res;
  end
  $f$;

  v_antes := pg_temp.snap();

  -- 1) políticas que são só uma chamada sem argumento: passam a ser calculadas uma vez por consulta
  for r in
    select tablename, policyname, qual, with_check from pg_policies
     where schemaname = 'gestao'
       and (qual is not null or with_check is not null)
       and (qual is null or qual ~ '^gestao\.(e_admin|ativa|e_socia|trafego_ve|trafego_admin)\(\)$')
       and (with_check is null or with_check ~ '^gestao\.(e_admin|ativa|e_socia|trafego_ve|trafego_admin)\(\)$')
  loop
    execute format('alter policy %I on gestao.%I %s %s', r.policyname, r.tablename,
      case when r.qual is not null then 'using ((select ' || r.qual || '))' else '' end,
      case when r.with_check is not null then 'with check ((select ' || r.with_check || '))' else '' end);
  end loop;

  -- 2) tarefas
  alter policy tarefas_sel on gestao.tarefas using (
    (select gestao.ativa())
    and ((select gestao.e_admin())
         or responsavel_id = (select auth.uid())
         or criado_por = (select auth.uid())
         or gestao.atua_na_tarefa(id)
         or (cliente_id is not null and gestao.pode_ver(cliente_id, area_id)))
  );
  alter policy tarefas_upd on gestao.tarefas
    using ((select gestao.e_admin()) or responsavel_id = (select auth.uid()) or gestao.e_responsavel(id))
    with check ((select gestao.e_admin()) or responsavel_id = (select auth.uid()) or gestao.e_responsavel(id));
  alter policy tarefas_ins on gestao.tarefas with check (
    (select gestao.e_admin())
    or (responsavel_id = (select auth.uid()) and criado_por = (select auth.uid()) and etapa_atual is null
        and (cliente_id is null or gestao.pode_ver(cliente_id, area_id)))
  );

  -- 3) tabelas filhas da tarefa: admin vê tudo (e_admin já implica pessoa ativa), os demais seguem a regra de sempre
  alter policy tarefa_etapas_sel on gestao.tarefa_etapas using ((select gestao.e_admin()) or gestao.pode_ver_tarefa(tarefa_id));
  alter policy tarefa_responsaveis_sel on gestao.tarefa_responsaveis using ((select gestao.e_admin()) or gestao.pode_ver_tarefa(tarefa_id));
  alter policy tarefa_lancamentos_sel on gestao.tarefa_lancamentos using ((select gestao.e_admin()) or gestao.pode_ver_tarefa(tarefa_id));
  alter policy links_sel on gestao.links using ((select gestao.e_admin()) or gestao.pode_ver_tarefa(tarefa_id));
  alter policy comentarios_sel on gestao.comentarios using ((select gestao.e_admin()) or gestao.pode_ver_tarefa(tarefa_id));
  alter policy historico_sel on gestao.historico using ((select gestao.e_admin()) or gestao.pode_ver_tarefa(tarefa_id));

  -- 4) tarefa pessoal: mesma regra, mas a segunda consulta só roda quando a tarefa é pessoal (CASE garante a ordem)
  create or replace function gestao.pode_pessoal(p_tarefa uuid)
  returns boolean language sql stable security definer set search_path to 'gestao', 'public' as $f2$
    select case
      when not exists (select 1 from gestao.tarefas t where t.id = p_tarefa and t.pessoal) then true
      else exists (
        select 1 from gestao.tarefas t
        where t.id = p_tarefa and t.pessoal and gestao.ativa()
          and (t.responsavel_id = auth.uid()
               or t.criado_por = auth.uid()
               or gestao.e_responsavel(t.id)
               or (gestao.e_socia()
                   and exists (select 1 from gestao.pessoas o
                               where o.socia and o.id in (t.responsavel_id, t.criado_por))))
      )
    end;
  $f2$;

  -- 5) conferência: ninguém pode ter passado a ver algo diferente
  v_depois := pg_temp.snap();
  if v_antes is distinct from v_depois then
    raise exception 'a visibilidade mudou, nada foi alterado. Diferem: %',
      (select string_agg(a.key, ', ') from jsonb_each_text(v_antes) a where v_depois ->> a.key is distinct from a.value);
  end if;
end $$;
