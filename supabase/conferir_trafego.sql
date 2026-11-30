-- Conferência da importação do Tráfego. Só leitura: pode rodar quantas vezes quiser.
-- Esperado: contas 17, frentes 9, semanas 133, papéis 4, config 4.
select 'contas' as tabela, count(*) as n from gestao.trafego_contas
union all select 'frentes', count(*) from gestao.trafego_frentes
union all select 'semanas', count(*) from gestao.trafego_semanas
union all select 'papeis', count(*) from gestao.trafego_papeis
union all select 'config', count(*) from gestao.trafego_config;

-- Totais por conta e funil extra (comparar com o painel)
select c.legado_id as conta, coalesce(f.legado_id, '(principal)') as frente, c.ativa,
       count(*) as semanas, round(sum(s.investimento), 2) as investimento, sum(s.vendas) as vendas,
       (c.cliente_id is not null) as ligada_a_cliente, (c.gestor_id is not null) as tem_gestor
from gestao.trafego_semanas s
join gestao.trafego_contas c on c.id = s.conta_id
left join gestao.trafego_frentes f on f.id = s.frente_id
group by 1, 2, 3, c.cliente_id, c.gestor_id
order by 1, 2;

-- Papéis (esperado: Iza e Isa admin, Jony head, Matheus gestor; Bia fora)
select p.nome, tp.papel from gestao.trafego_papeis tp join gestao.pessoas p on p.id = tp.pessoa_id order by 2, 1;

-- Semanas sem autor (esperado: 0)
select count(*) filter (where por_id is null) as sem_autor, count(*) as total from gestao.trafego_semanas;
