-- 42: funções de disparo e de publicação. Rodar depois do 41. Pode rodar de novo.
-- Antes, "Publicar" e "Disparar" usavam a mesma função (social), então não dava para ter o disparo sempre
-- com o Rafael e a publicação com a Bia ou o Jony. Agora:
--   disparo  -> Rafael Dev por padrão (etapa "Disparar" do tipo Mensagem ou e-mail)
--   trafego  -> publicação de anúncio (Jony, quando o cliente é de tráfego). SEM padrão: defina em Admin > Papéis.
--   social   -> publicação orgânica (Bia). SEM padrão: defina em Admin > Papéis.
-- Tipos novos: "Anúncio" (publica o trafego) e "Post orgânico" (publica o social). O tipo antigo
-- "Post ou anúncio" fica inativo: as tarefas que já nasceram dele continuam funcionando.
-- Tarefas já criadas não mudam de responsável; vale só para as próximas.

do $$
declare m uuid;
begin
  -- 1) Disparo: padrão Rafael Dev (só entra se a função ainda não tem padrão)
  insert into gestao.papel_padrao (papel, pessoa_id)
  select 'disparo', p.id from gestao.pessoas p
   where p.ativo and p.nome ilike 'rafael%dev%'
   order by p.nome limit 1
  on conflict (papel) do nothing;

  update gestao.modelos_etapa me set papel = 'disparo'
    from gestao.modelos_peca mp
   where mp.id = me.modelo_id and mp.nome = 'Mensagem ou e-mail' and me.nome = 'Disparar';

  -- 2) Anúncio: copy, aprovação, design, aprovação, publicação pelo tráfego
  insert into gestao.modelos_peca (nome) values ('Anúncio') on conflict (nome) do nothing;
  select id into m from gestao.modelos_peca where nome = 'Anúncio';
  insert into gestao.modelos_etapa (modelo_id, ordem, nome, estado, papel, sla_dias_uteis) values
    (m, 1, 'Escrever copy',  'Copy criada',     'copy',      1),
    (m, 2, 'Aprovar copy',   'Copy aprovada',   'aprovador', 1),
    (m, 3, 'Fazer design',   'Design feito',    'design',    1),
    (m, 4, 'Aprovar design', 'Design aprovado', 'aprovador', 1),
    (m, 5, 'Publicar',       'Publicado',       'trafego',   1)
    on conflict (modelo_id, ordem) do nothing;

  -- 3) Post orgânico: as mesmas etapas, publicação pelo social
  insert into gestao.modelos_peca (nome) values ('Post orgânico') on conflict (nome) do nothing;
  select id into m from gestao.modelos_peca where nome = 'Post orgânico';
  insert into gestao.modelos_etapa (modelo_id, ordem, nome, estado, papel, sla_dias_uteis) values
    (m, 1, 'Escrever copy',  'Copy criada',     'copy',      1),
    (m, 2, 'Aprovar copy',   'Copy aprovada',   'aprovador', 1),
    (m, 3, 'Fazer design',   'Design feito',    'design',    1),
    (m, 4, 'Aprovar design', 'Design aprovado', 'aprovador', 1),
    (m, 5, 'Publicar',       'Publicado',       'social',    1)
    on conflict (modelo_id, ordem) do nothing;

  -- 4) Post de blog (artigo com SEO): escrever, aprovar e publicar no site
  insert into gestao.modelos_peca (nome) values ('Post de blog') on conflict (nome) do nothing;
  select id into m from gestao.modelos_peca where nome = 'Post de blog';
  insert into gestao.modelos_etapa (modelo_id, ordem, nome, estado, papel, sla_dias_uteis) values
    (m, 1, 'Escrever artigo',  'Artigo escrito',   'copy',      1),
    (m, 2, 'Aprovar artigo',   'Artigo aprovado',  'aprovador', 1),
    (m, 3, 'Publicar artigo',  'Artigo publicado', 'site',      1)
    on conflict (modelo_id, ordem) do nothing;

  -- 5) O tipo antigo sai da lista de escolha (as tarefas que já usam continuam)
  update gestao.modelos_peca set ativo = false where nome = 'Post ou anúncio';
end $$;

-- Conferência: Rafael aparece como padrão de disparo; Anúncio publica trafego; Post orgânico publica social
select 'padrao' as o_que, papel as nome, (select nome from gestao.pessoas where id = pessoa_id) as valor
  from gestao.papel_padrao
union all
select 'tipo', mp.nome || case when mp.ativo then '' else ' (inativo)' end,
       string_agg(me.ordem || '.' || me.nome || ' [' || me.papel || ']', ', ' order by me.ordem)
  from gestao.modelos_peca mp join gestao.modelos_etapa me on me.modelo_id = mp.id
 where mp.nome in ('Anúncio', 'Post orgânico', 'Post de blog', 'Post ou anúncio', 'Mensagem ou e-mail')
 group by mp.nome, mp.ativo
order by 1, 2;
