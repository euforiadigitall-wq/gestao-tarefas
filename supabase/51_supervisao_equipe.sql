-- 51: aba "Gestão da equipe", só para as sócias (Iza e Isa). Rodar depois do 50. Pode rodar de novo.
-- Mostra o que cada admin que não é sócia (hoje Bia e Jony) concluiu na semana e o que está em atraso agora.
-- A trava fica aqui no banco: quem não é sócia recebe erro, mesmo sendo admin e mesmo chamando a função por fora da tela.
-- Só leitura: a função não muda nenhuma tarefa.

-- 1. Só uma sócia (ou o SQL Editor) muda quem é sócia. Antes, qualquer admin conseguiria se marcar como sócia
--    por fora da tela e passaria a ver as tarefas pessoais e esta aba.
create or replace function gestao._proteger_socia() returns trigger
language plpgsql security definer set search_path = gestao, public as $$
begin
  if auth.uid() is null or gestao.e_socia() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.socia then raise exception 'apenas sócia muda quem é sócia'; end if;
  elsif new.socia is distinct from old.socia or (old.socia and new.id is distinct from old.id) then
    raise exception 'apenas sócia muda quem é sócia';
  end if;
  return new;
end;
$$;
revoke execute on function gestao._proteger_socia() from public, anon, authenticated;
drop trigger if exists pessoas_proteger_socia on gestao.pessoas;
create trigger pessoas_proteger_socia before insert or update on gestao.pessoas
  for each row execute function gestao._proteger_socia();

-- 2. Os dados da aba. p_ini e p_fim são dias de Brasília, os dois incluídos.
-- Concluída: tarefa simples em que a pessoa é a responsável (ou co-responsável que deu a baixa) e, nas peças com
-- etapas, cada etapa que era da pessoa. Atrasada: a tarefa ou etapa que está com ela agora, com prazo antes de hoje.
-- Ficam fora: tarefas pessoais e as marcadas [Cancelada na agenda]. Reunião = tarefa com horário.
create or replace function gestao.supervisao_equipe(p_ini date, p_fim date) returns jsonb
language plpgsql stable security definer set search_path = gestao, public as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_de timestamptz := p_ini::timestamp at time zone 'America/Sao_Paulo';
  v_ate timestamptz := (p_fim + 1)::timestamp at time zone 'America/Sao_Paulo';
begin
  if not gestao.e_socia() then
    raise exception 'apenas sócias';
  end if;
  if p_ini is null or p_fim is null or p_fim < p_ini or p_fim - p_ini > 31 then
    raise exception 'período inválido';
  end if;

  return (
    with equipe as (
      select id, nome from gestao.pessoas where ativo and papel = 'admin' and not socia
    ),
    base as (
      select t.*, c.nome as cliente
      from gestao.tarefas t
      left join gestao.clientes c on c.id = t.cliente_id
      where not t.pessoal and t.titulo not ilike '%[Cancelada na agenda]%'
    ),
    feitas as (
      -- etapas de peça
      select e.responsavel_id as pessoa_id, b.id, b.titulo, b.cliente, e.nome as etapa, e.prazo_previsto as prazo,
             e.concluida_em, e.concluida_por, false as reuniao
      from gestao.tarefa_etapas e
      join base b on b.id = e.tarefa_id
      where e.concluida_em >= v_de and e.concluida_em < v_ate and e.concluida_por is not null
        and e.responsavel_id in (select id from equipe)
      union all
      -- tarefa simples, e peça encerrada de uma vez pela baixa em massa (sem etapa concluída no mesmo instante)
      select q.id, b.id, b.titulo, b.cliente, null, b.prazo, b.concluida_em, b.concluida_por, b.horario is not null
      from base b
      join equipe q on q.id = b.responsavel_id
        or (q.id = b.concluida_por
            and exists (select 1 from gestao.tarefa_responsaveis r where r.tarefa_id = b.id and r.pessoa_id = q.id))
      where b.status = 'concluida' and b.concluida_em >= v_de and b.concluida_em < v_ate
        and not exists (select 1 from gestao.tarefa_etapas e where e.tarefa_id = b.id and e.concluida_em = b.concluida_em)
    ),
    atrasadas as (
      select b.responsavel_id as pessoa_id, b.id, b.titulo, b.cliente, e.nome as etapa,
             coalesce(e.prazo_previsto, b.prazo) as prazo, b.horario is not null and b.etapa_atual is null as reuniao,
             count(*) over (partition by b.responsavel_id, lower(trim(b.titulo)), b.cliente_id, coalesce(e.prazo_previsto, b.prazo)) as iguais
      from base b
      left join gestao.tarefa_etapas e on e.tarefa_id = b.id and e.ordem = b.etapa_atual
      where b.status <> 'concluida' and b.arquivada_em is null
        and b.responsavel_id in (select id from equipe)
        and coalesce(e.prazo_previsto, b.prazo) < v_hoje
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'pessoa_id', q.id,
      'nome', q.nome,
      'concluidas', (select coalesce(jsonb_agg(jsonb_build_object(
            'id', f.id, 'titulo', f.titulo, 'cliente', f.cliente, 'etapa', f.etapa, 'prazo', f.prazo,
            'concluida_em', f.concluida_em, 'reuniao', f.reuniao,
            'por', case when f.concluida_por is distinct from q.id
                        then (select split_part(p.nome, ' ', 1) from gestao.pessoas p where p.id = f.concluida_por) end
          ) order by f.concluida_em desc, f.titulo), '[]'::jsonb) from feitas f where f.pessoa_id = q.id),
      'atrasadas', (select coalesce(jsonb_agg(jsonb_build_object(
            'id', a.id, 'titulo', a.titulo, 'cliente', a.cliente, 'etapa', a.etapa, 'prazo', a.prazo,
            'reuniao', a.reuniao, 'repetida', a.iguais > 1
          ) order by a.prazo, a.titulo), '[]'::jsonb) from atrasadas a where a.pessoa_id = q.id)
    ) order by q.nome), '[]'::jsonb)
    from equipe q
  );
end;
$$;
revoke execute on function gestao.supervisao_equipe(date, date) from public, anon;
grant execute on function gestao.supervisao_equipe(date, date) to authenticated;

notify pgrst, 'reload schema';

-- Conferência: quem vê a aba e quem aparece nela
select case when socia then 'vê a aba' else 'aparece na aba' end as o_que, nome
from gestao.pessoas where ativo and papel = 'admin' order by 1, 2;
