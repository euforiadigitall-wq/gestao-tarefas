# gestao-tarefas

Sistema interno de tarefas e lançamentos da EuforIA Digital. Substitui o ClickUp. Uso só da equipe.

## Regras do produto (decididas pela Iza)
- Lista plana: sem subtarefas, sem campos personalizados, sem pastas, sem tags, sem prioridades em vários níveis, sem cronômetro.
- Esteira: uma peça é um card. Cada tipo de peça tem a sua sequência de ações. O estado fica no particípio (Criada, Revisada, Aprovada, Publicada) e a próxima ação no infinitivo (Revisar). Tarefa futura aparece cinza, "na fila".
- Admins (Iza, Isa, Bia, Jony): criam tarefa com esteira, atribuem a outros, concluem e arquivam em massa, apagam, gerenciam acessos. Membros (Matheus, Rapha, Rafael Dev): tarefa simples para si e tarefa por tipo (Site, Calendário editorial etc.); no tipo as etapas vão para o responsável padrão de cada função (Admin, Papéis), o membro não escolhe pessoas.
- Membro só vê clientes liberados (por área: Tráfego ou Lançamentos). Quem é responsável sempre vê a própria tarefa.
- Prazos em dias úteis, sem feriados.
- Lançamento: 6 etapas fixas (aquecimento, captação, abertura do carrinho, vendas, pós-vendas, debriefing); 8 entregáveis dentro delas (manychat, mensagens, páginas, anúncios, posts/stories, site principal, notícias, e-mails).
- Tarefas do portal Arco (clientes) ficam fora deste sistema.

## Técnico
- Next.js (App Router) + TypeScript + Tailwind 4 + Supabase. Deploy na Vercel.
- Mesmo projeto Supabase do CRM, schema próprio `gestao`. Os scripts estão em `supabase/` (rodar 01, 02, 03 nesta ordem).
- Toda regra de acesso está no banco (RLS e funções). A tela nunca decide permissão sozinha.
- No navegador e no servidor do app só a chave pública (`NEXT_PUBLIC_SUPABASE_ANON_KEY`). A `service_role` nunca entra em código, env da Vercel ou commit. O n8n do gestão usa o usuário de banco `gestao_n8n` (script `supabase/05_usuario_n8n.sql`, fluxos `n8n/*_v2.json`), que só enxerga o schema `gestao`. Os scripts 04 e 05 rodam depois do 03.
- Tema claro e escuro via `data-theme` no `<html>` e tokens em `app/globals.css`. Qualquer cor nova entra como token nos dois temas.
- Textos da interface em português, direto, sem travessão e sem tom de propaganda.

## Estado
- Pronto: login, esqueci/nova senha, tela Hoje (atrasadas, na sua vez, na fila), tarefa simples, concluir, concluir etapa, devolver com motivo, ver o dia de outra pessoa (admin).
- Celular (02/12/2026): barra de abas fixa embaixo (Hoje, Agenda, Quadro, Clientes e Mais) em `components/BarraAbas.tsx`, cabeçalho enxuto e mês da Agenda em grade compacta (toque no dia abre a visão Dia). A barra lateral continua só no computador
- Importar lançamento de planilha (10/12/2026): em Lançamentos, admin envia um .xlsx (abas Lançamento, Entregáveis e Tarefas simples), confere a prévia e grava tudo em uma transação (`supabase/44_importar_lancamento.sql`, **rodar antes de usar**; a prévia executa e desfaz). Leitura e validação em `lib/importar-lancamento.ts`, tela em `components/ImportarLancamento.tsx`. Anúncio: o nome na coluna Social vira o tráfego. Tarefa simples com pessoa fora do cadastro é ignorada e listada
- Peça Encontro Arco (11/12/2026): `supabase/49_encerrar_encontros_passados.sql` (**rodar antes de usar**). A data do encontro vem das notas da peça ("Encontro em DD/MM"); `_recalcular_prazos` passa a fixar os prazos pelo encontro (esqueleto D-3, revisar esqueleto D-2, deck D-1, revisar deck no dia) e `gestao.encerrar_encontros_passados(executar)` conclui sozinha a peça cujo encontro já passou (pg_cron, 00h05 de Brasília). Peça sem data nas notas não é tocada
- Data da peça de esteira (11/12/2026): na gaveta da tarefa, o campo Prazo muda a data da etapa atual (as seguintes contam a partir dela); "Voltar ao automático" tira a data. `supabase/50_mudar_prazo_etapa.sql` (**rodar depois do 49**): coluna `tarefa_etapas.prazo_fixo`, `_recalcular_prazos` respeita a data fixa e RPC `gestao.mudar_prazo_etapa`. Ação `mudarPrazoEtapa` em `app/(app)/hoje/actions.ts`
- Gestão da equipe (29/12/2026): `/equipe`, visível só para as sócias. Concluídas da semana e atrasadas de agora de cada admin que não é sócia (Bia e Jony). `supabase/51_supervisao_equipe.sql` (**rodar antes de usar**): RPC `gestao.supervisao_equipe` com trava `e_socia()`, e gatilho que só deixa sócia mudar a coluna `pessoas.socia`
- Próximo: criar tarefa com esteira (admin), Quadro, Cronograma, lançamentos, Admin (pessoas, acessos, tipos de peça, papéis por cliente), seleção em massa, colar lista, comentários, busca, visão por cliente.
