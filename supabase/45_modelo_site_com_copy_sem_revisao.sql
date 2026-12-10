-- Tipo de peça para páginas e fluxos de ManyChat: copy, desenvolver e publicar, sem aprovar copy nem revisar.
-- Rodar depois do 44. Pode rodar mais de uma vez.
do $$
declare
  m uuid;
begin
  insert into gestao.modelos_peca (nome) values ('Site com copy, sem revisão') on conflict (nome) do nothing;
  select id into m from gestao.modelos_peca where nome = 'Site com copy, sem revisão';
  insert into gestao.modelos_etapa (modelo_id, ordem, nome, estado, papel, sla_dias_uteis) values
    (m, 1, 'Escrever copy', 'Copy criada',  'copy', 1),
    (m, 2, 'Desenvolver',   'Desenvolvido', 'dev',  1),
    (m, 3, 'Publicar',      'Publicado',    'dev',  1)
    on conflict (modelo_id, ordem) do nothing;
end $$;

select nome from gestao.modelos_peca where nome like 'Site%' order by nome;
