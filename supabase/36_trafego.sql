-- 36: Tráfego dentro do gestão (traz o "Painel de Tráfego" do Claude, com todo o histórico).
-- RASCUNHO: ainda não rodado. Rodar depois do 35. Pode rodar de novo.
--
-- Acesso do Tráfego é SEPARADO do papel do gestão: quem não está em trafego_papeis não vê nada,
-- mesmo sendo admin do gestão (ex.: Bia). gestao.e_admin() não é usado aqui de propósito.
--   admin  = Iza e Isa  (editam tudo, inclusive semanas passadas, contas, metas e acessos)
--   head   = Jony        (edita todas as contas, só a semana atual)
--   gestor = Matheus     (edita só as contas dele, só a semana atual)
-- Todos os papéis enxergam a tabela inteira.

-- 1) Quem tem acesso ao Tráfego e com qual papel
create table if not exists gestao.trafego_papeis (
  pessoa_id uuid primary key references gestao.pessoas (id) on delete cascade,
  papel text not null check (papel in ('admin', 'head', 'gestor'))
);

create or replace function gestao.trafego_papel() returns text
language sql stable security definer set search_path = gestao, public as $$
  select tp.papel from gestao.trafego_papeis tp
  join gestao.pessoas p on p.id = tp.pessoa_id
  where tp.pessoa_id = auth.uid() and p.ativo;
$$;

create or replace function gestao.trafego_ve() returns boolean
language sql stable security definer set search_path = gestao, public as $$
  select gestao.trafego_papel() is not null;
$$;

create or replace function gestao.trafego_admin() returns boolean
language sql stable security definer set search_path = gestao, public as $$
  select gestao.trafego_papel() = 'admin';
$$;

-- Sexta-feira da semana atual (a que o painel sempre usou), no horário de Brasília
create or replace function gestao.trafego_sexta_atual() returns date
language sql stable as $$
  select d - ((extract(dow from d)::int - 5 + 7) % 7)
  from (select (now() at time zone 'America/Sao_Paulo')::date as d) x;
$$;

-- 2) Contas (cliente + funil principal). cliente_id fica vazio para contas sem cliente no gestão (ex.: MBW, Renata).
create table if not exists gestao.trafego_contas (
  id uuid primary key default gen_random_uuid(),
  legado_id text unique,                       -- id antigo do painel (ex.: 'luis-scheid')
  nome text not null,
  cliente_id uuid references gestao.clientes (id),
  gestor_id uuid references gestao.pessoas (id),
  funil text not null default '',
  produto_principal text not null default '',
  preco_produto numeric(12,2),
  cpa_meta numeric(12,2),
  cpa_meta_fixa boolean not null default false,
  ativa boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Funis extras da mesma conta (ex.: Virgínia tem low ticket, leads e lançamento pago)
create table if not exists gestao.trafego_frentes (
  id uuid primary key default gen_random_uuid(),
  conta_id uuid not null references gestao.trafego_contas (id) on delete cascade,
  legado_id text,                              -- id antigo da frente (ex.: 'fleads')
  funil text not null default '',
  produto_principal text not null default '',
  preco_produto numeric(12,2),
  cpa_meta numeric(12,2),
  cpa_meta_fixa boolean not null default false,
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (conta_id, legado_id)
);

-- 3) Semanas: o histórico. Guarda a meta e o preço que valiam na época.
create table if not exists gestao.trafego_semanas (
  id uuid primary key default gen_random_uuid(),
  conta_id uuid not null references gestao.trafego_contas (id) on delete cascade,
  frente_id uuid references gestao.trafego_frentes (id) on delete cascade,
  semana date not null,                        -- sexta-feira
  investimento numeric(12,2),
  vendas numeric(12,2),                        -- vendas, conversas, leads ou trials, conforme o funil
  cpa_atual numeric(12,2),
  roas numeric(10,2),
  cpa_meta_usada numeric(12,2),
  preco_usado numeric(12,2),
  criativos_ativos int,
  custo_ic numeric(12,2),
  custo_view numeric(12,2),
  semaforo_manual text check (semaforo_manual in ('verde', 'amarelo', 'vermelho')),
  por_id uuid references gestao.pessoas (id),
  em timestamptz not null default now()
);
create unique index if not exists trafego_semanas_uk
  on gestao.trafego_semanas (conta_id, coalesce(frente_id, '00000000-0000-0000-0000-000000000000'::uuid), semana);
create index if not exists trafego_semanas_semana on gestao.trafego_semanas (semana);

-- CPA e ROAS saem do que o gestor digita, como no painel: CPA = investimento / vendas; ROAS = vendas x preço / investimento.
create or replace function gestao._trafego_derivar() returns trigger
language plpgsql as $$
begin
  new.cpa_atual := case when new.investimento is not null and new.vendas is not null and new.vendas > 0
                        then round(new.investimento / new.vendas, 2) end;
  new.roas := case when new.investimento is not null and new.investimento > 0 and new.vendas is not null and new.preco_usado is not null
                   then round(new.vendas * new.preco_usado / new.investimento, 2) end;
  return new;
end $$;
drop trigger if exists trafego_semanas_derivar on gestao.trafego_semanas;
create trigger trafego_semanas_derivar before insert or update on gestao.trafego_semanas
  for each row execute function gestao._trafego_derivar();

-- 4) Comentários da semana (o texto que o gestor escreve e vira a pauta de segunda)
create table if not exists gestao.trafego_comentarios (
  id uuid primary key default gen_random_uuid(),
  legado_id text unique,
  conta_id uuid not null references gestao.trafego_contas (id) on delete cascade,
  semana date not null,
  autor_id uuid references gestao.pessoas (id),
  texto text not null,
  em timestamptz not null default now(),
  editado_em timestamptz
);
create index if not exists trafego_comentarios_conta on gestao.trafego_comentarios (conta_id, semana);

-- 5) Ficha da conta
create table if not exists gestao.trafego_fichas (
  conta_id uuid primary key references gestao.trafego_contas (id) on delete cascade,
  esteira text,
  acessos_obs text,
  acessos_status jsonb not null default '{}'::jsonb,   -- {conta_anuncios: 'liberado'|'pendente'|'nao_se_aplica', ...}
  pasta_criativos_url text,
  cadencia_anuncios text,
  historico text,
  pontos_atencao text,
  atualizado_em timestamptz,
  atualizado_por uuid references gestao.pessoas (id)
);

-- 6) Metas por funil (as porcentagens que calculam o semáforo)
create table if not exists gestao.trafego_config (
  funil text primary key,
  cpa_meta_pct numeric(6,4),
  pausa_sem_venda_pct numeric(6,4),
  julga_a_partir_pct numeric(6,4),
  custo_view_pct numeric(6,4),
  custo_ic_pct numeric(6,4),
  roas_escala_min numeric(6,2),
  roas_protegido_min numeric(6,2)
);

-- 7) Quem edita o quê
create or replace function gestao.trafego_edita_conta(p_conta uuid) returns boolean
language sql stable security definer set search_path = gestao, public as $$
  select case gestao.trafego_papel()
    when 'admin' then true
    when 'head' then true
    when 'gestor' then exists (select 1 from gestao.trafego_contas c where c.id = p_conta and c.gestor_id = auth.uid())
    else false end;
$$;

-- Semana atual: head e gestor. Semanas passadas: só admin.
create or replace function gestao.trafego_edita_semana(p_conta uuid, p_semana date) returns boolean
language sql stable security definer set search_path = gestao, public as $$
  select gestao.trafego_edita_conta(p_conta)
     and (p_semana = gestao.trafego_sexta_atual() or gestao.trafego_admin());
$$;

alter table gestao.trafego_papeis enable row level security;
alter table gestao.trafego_contas enable row level security;
alter table gestao.trafego_frentes enable row level security;
alter table gestao.trafego_semanas enable row level security;
alter table gestao.trafego_comentarios enable row level security;
alter table gestao.trafego_fichas enable row level security;
alter table gestao.trafego_config enable row level security;

drop policy if exists trafego_papeis_sel on gestao.trafego_papeis;
create policy trafego_papeis_sel on gestao.trafego_papeis for select to authenticated using (gestao.trafego_ve());
drop policy if exists trafego_papeis_adm on gestao.trafego_papeis;
create policy trafego_papeis_adm on gestao.trafego_papeis for all to authenticated
  using (gestao.trafego_admin()) with check (gestao.trafego_admin());

-- Contas, frentes e metas: todos veem; só admin altera
drop policy if exists trafego_contas_sel on gestao.trafego_contas;
create policy trafego_contas_sel on gestao.trafego_contas for select to authenticated using (gestao.trafego_ve());
drop policy if exists trafego_contas_adm on gestao.trafego_contas;
create policy trafego_contas_adm on gestao.trafego_contas for all to authenticated
  using (gestao.trafego_admin()) with check (gestao.trafego_admin());

drop policy if exists trafego_frentes_sel on gestao.trafego_frentes;
create policy trafego_frentes_sel on gestao.trafego_frentes for select to authenticated using (gestao.trafego_ve());
drop policy if exists trafego_frentes_adm on gestao.trafego_frentes;
create policy trafego_frentes_adm on gestao.trafego_frentes for all to authenticated
  using (gestao.trafego_admin()) with check (gestao.trafego_admin());

drop policy if exists trafego_config_sel on gestao.trafego_config;
create policy trafego_config_sel on gestao.trafego_config for select to authenticated using (gestao.trafego_ve());
drop policy if exists trafego_config_adm on gestao.trafego_config;
create policy trafego_config_adm on gestao.trafego_config for all to authenticated
  using (gestao.trafego_admin()) with check (gestao.trafego_admin());

-- Semanas: todos veem; edita quem pode editar a conta naquela semana
drop policy if exists trafego_semanas_sel on gestao.trafego_semanas;
create policy trafego_semanas_sel on gestao.trafego_semanas for select to authenticated using (gestao.trafego_ve());
drop policy if exists trafego_semanas_ins on gestao.trafego_semanas;
create policy trafego_semanas_ins on gestao.trafego_semanas for insert to authenticated
  with check (gestao.trafego_edita_semana(conta_id, semana));
drop policy if exists trafego_semanas_upd on gestao.trafego_semanas;
create policy trafego_semanas_upd on gestao.trafego_semanas for update to authenticated
  using (gestao.trafego_edita_semana(conta_id, semana)) with check (gestao.trafego_edita_semana(conta_id, semana));
drop policy if exists trafego_semanas_del on gestao.trafego_semanas;
create policy trafego_semanas_del on gestao.trafego_semanas for delete to authenticated
  using (gestao.trafego_admin());

-- Comentários: todos veem; quem edita a conta comenta; só o autor muda o próprio; admin apaga
drop policy if exists trafego_coment_sel on gestao.trafego_comentarios;
create policy trafego_coment_sel on gestao.trafego_comentarios for select to authenticated using (gestao.trafego_ve());
drop policy if exists trafego_coment_ins on gestao.trafego_comentarios;
create policy trafego_coment_ins on gestao.trafego_comentarios for insert to authenticated
  with check (gestao.trafego_edita_conta(conta_id) and autor_id = auth.uid());
drop policy if exists trafego_coment_upd on gestao.trafego_comentarios;
create policy trafego_coment_upd on gestao.trafego_comentarios for update to authenticated
  using (autor_id = auth.uid()) with check (autor_id = auth.uid());
drop policy if exists trafego_coment_del on gestao.trafego_comentarios;
create policy trafego_coment_del on gestao.trafego_comentarios for delete to authenticated
  using (autor_id = auth.uid() or gestao.trafego_admin());

-- Ficha: todos veem; edita quem edita a conta
drop policy if exists trafego_fichas_sel on gestao.trafego_fichas;
create policy trafego_fichas_sel on gestao.trafego_fichas for select to authenticated using (gestao.trafego_ve());
drop policy if exists trafego_fichas_ins on gestao.trafego_fichas;
create policy trafego_fichas_ins on gestao.trafego_fichas for insert to authenticated
  with check (gestao.trafego_edita_conta(conta_id));
drop policy if exists trafego_fichas_upd on gestao.trafego_fichas;
create policy trafego_fichas_upd on gestao.trafego_fichas for update to authenticated
  using (gestao.trafego_edita_conta(conta_id)) with check (gestao.trafego_edita_conta(conta_id));

grant select, insert, update, delete on
  gestao.trafego_papeis, gestao.trafego_contas, gestao.trafego_frentes, gestao.trafego_semanas,
  gestao.trafego_comentarios, gestao.trafego_fichas, gestao.trafego_config
to authenticated;
grant execute on function gestao.trafego_papel(), gestao.trafego_ve(), gestao.trafego_admin(),
  gestao.trafego_sexta_atual(), gestao.trafego_edita_conta(uuid), gestao.trafego_edita_semana(uuid, date)
to authenticated;

-- 8) Papéis iniciais (Bia fica de fora de propósito). Quem ainda não existe em pessoas fica de fora.
insert into gestao.trafego_papeis (pessoa_id, papel)
select p.id, v.papel
from (values ('Iza', 'admin'), ('Isa', 'admin'), ('Jony', 'head'), ('Matheus', 'gestor')) as v(apelido, papel)
join gestao.pessoas p on lower(p.apelido) = lower(v.apelido)
on conflict (pessoa_id) do update set papel = excluded.papel;

-- 9) Quem aparece no painel (decisão da Iza em 30/11/2026). Ocultar não apaga: o histórico fica guardado.
--    Roda depois da importação das contas; antes dela não faz nada.
update gestao.trafego_contas set ativa = false where legado_id in ('luis-scheid', 'mbw');
update gestao.trafego_contas set ativa = true where legado_id = 'mayara';
