-- 47: acelerar as regras de acesso de clientes e lançamentos para admin, sem mudar quem vê o quê. Rodar depois do 46. Pode rodar de novo.
-- O que muda: nas políticas de leitura abaixo, "é admin?" passa a ser perguntado antes e UMA vez por consulta.
-- Hoje a regra chama pode_ver_cliente(id) ou pode_ver_lancamento(id) em cada linha, mesmo para admin.
-- Quem não é admin continua caindo na mesma regra de antes.
-- Segurança: igual ao 46, o script tira uma "foto" do que cada pessoa enxerga em todas as tabelas antes e depois.
-- Se qualquer pessoa passar a ver algo diferente, o script falha e o banco desfaz tudo (nada fica gravado).

do $$
declare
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

  alter policy clientes_sel on gestao.clientes using ((select gestao.e_admin()) or gestao.pode_ver_cliente(id));
  alter policy cliente_papeis_sel on gestao.cliente_papeis using ((select gestao.e_admin()) or gestao.pode_ver_cliente(cliente_id));

  alter policy lancamentos_sel on gestao.lancamentos using ((select gestao.e_admin()) or gestao.pode_ver_lancamento(id));
  alter policy lancamento_etapas_sel on gestao.lancamento_etapas using ((select gestao.e_admin()) or gestao.pode_ver_lancamento(lancamento_id));
  alter policy lancamento_papeis_sel on gestao.lancamento_papeis using ((select gestao.e_admin()) or gestao.pode_ver_lancamento(lancamento_id));
  alter policy lancamento_checklist_sel on gestao.lancamento_checklist
    using ((select gestao.e_admin()) or (gestao.ativa() and (pessoa_id = (select auth.uid()) or gestao.pode_ver_lancamento(lancamento_id))));
  alter policy debriefing_sel on gestao.debriefing using ((select gestao.e_admin()) or gestao.pode_ver_lancamento(lancamento_id));
  alter policy entregaveis_sel on gestao.entregaveis using ((select gestao.e_admin()) or gestao.pode_ver_lanc_etapa(lancamento_etapa_id));
  alter policy entregavel_checklist_sel on gestao.entregavel_checklist using ((select gestao.e_admin()) or gestao.pode_ver_entregavel(entregavel_id));
  alter policy lanc_comandos_sel on gestao.lanc_comandos using ((select gestao.e_admin()) or gestao.pode_ver_entregavel(entregavel_id));
  alter policy lanc_mensagens_sel on gestao.lanc_mensagens using ((select gestao.e_admin()) or gestao.pode_ver_entregavel(entregavel_id));

  v_depois := pg_temp.snap();
  if v_antes is distinct from v_depois then
    raise exception 'a visibilidade mudou, nada foi alterado. Diferem: %',
      (select string_agg(a.key, ', ') from jsonb_each_text(v_antes) a where v_depois ->> a.key is distinct from a.value);
  end if;
end $$;
