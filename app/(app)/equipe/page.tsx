import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { dataHoraSP, ddmm, descreverPrazo, dias, diaSP, ehData, hojeSP, segundaDe, somarDias } from "@/lib/datas";
import { pessoaAtual, supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Gestão da equipe" };
export const dynamic = "force-dynamic";

interface Item { id: string; titulo: string; cliente: string | null; etapa: string | null; prazo: string | null; reuniao: boolean }
interface Concluida extends Item { concluida_em: string; por: string | null }
interface Atrasada extends Item { prazo: string; repetida: boolean }
interface Linha { pessoa_id: string; nome: string; concluidas: Concluida[]; atrasadas: Atrasada[] }

const atraso = (t: Concluida) => (t.prazo ? Math.max(0, dias(diaSP(t.concluida_em), t.prazo)) : 0);

// Maior grupo de baixas em até 10 minutos. Com 4 ou mais, vale conferir se o trabalho foi feito naquele dia.
function baixaEmLote(itens: Concluida[]): { n: number; quando: string } | null {
  const horas = itens.map((t) => t.concluida_em).sort((a, b) => Date.parse(a) - Date.parse(b));
  let melhor = { n: 0, quando: "" };
  let ini = 0;
  horas.forEach((h, i) => {
    while (Date.parse(h) - Date.parse(horas[ini]) > 600000) ini++;
    if (i - ini + 1 > melhor.n) melhor = { n: i - ini + 1, quando: horas[ini] };
  });
  return melhor.n >= 4 ? melhor : null;
}

export default async function Equipe({ searchParams }: { searchParams: Promise<{ semana?: string }> }) {
  const eu = await pessoaAtual();
  if (!eu) redirect("/login");
  // A trava de verdade está no banco (script 51). Aqui só evita mostrar uma tela vazia.
  if (!eu.socia) redirect("/hoje");

  const sp = await searchParams;
  const hoje = hojeSP();
  const atual = segundaDe(hoje);
  const valida = ehData(sp.semana) && !Number.isNaN(Date.parse(sp.semana)) && sp.semana <= hoje;
  const ini = valida ? segundaDe(sp.semana as string) : atual;
  const fim = somarDias(ini, 6);

  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc("supervisao_equipe", { p_ini: ini, p_fim: fim });
  const linhas = (data ?? []) as Linha[];
  const semanaAtual = ini === atual;

  return (
    <div className="mx-auto max-w-[1000px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Só para as sócias</p>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-none tracking-tight">Gestão da equipe</h1>
        </div>
        <nav aria-label="Semana" className="flex items-center gap-1">
          <Link href={`/equipe?semana=${somarDias(ini, -7)}`} className="btn btn-ghost !h-9 !w-9 !px-0" aria-label="Semana anterior"><ChevronLeft size={16} /></Link>
          <span className="mono min-w-[116px] text-center text-sm">{ddmm(ini)} a {ddmm(fim)}</span>
          {semanaAtual ? <span className="w-9" /> : (
            <>
              <Link href={`/equipe?semana=${somarDias(ini, 7)}`} className="btn btn-ghost !h-9 !w-9 !px-0" aria-label="Próxima semana"><ChevronRight size={16} /></Link>
              <Link href="/equipe" className="btn !h-9">Esta semana</Link>
            </>
          )}
        </nav>
      </div>

      {error ? (
        <p role="alert" className="mt-6 rounded-lg bg-dangerbg px-4 py-3 text-sm text-danger">
          Não consegui carregar a gestão da equipe. Confira se o script 51 foi rodado no Supabase.
        </p>
      ) : (
        <>
          <div className="panel mt-6 overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-left">
                  {["Pessoa", "Atrasadas agora", "Atraso mais antigo", "Concluídas na semana", "Depois do prazo"].map((c) => <th key={c} className="label px-4 py-2.5 font-normal">{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {linhas.map((l) => {
                  const tarde = l.concluidas.filter((t) => atraso(t) > 0).length;
                  const antiga = l.atrasadas[0];
                  return (
                    <tr key={l.pessoa_id} className="border-t border-[var(--line)]">
                      <td className="px-4 py-3 font-medium"><a href={`#p-${l.pessoa_id}`} className="hover:underline">{l.nome}</a></td>
                      <td className={`mono px-4 py-3 ${l.atrasadas.length ? "font-medium text-danger" : "text-tx3"}`}>{l.atrasadas.length}</td>
                      <td className={`mono px-4 py-3 ${antiga ? "" : "text-tx3"}`}>{antiga ? `${dias(hoje, antiga.prazo)} d` : "nenhum"}</td>
                      <td className="mono px-4 py-3">{l.concluidas.length}</td>
                      <td className={`mono px-4 py-3 ${tarde ? "" : "text-tx3"}`}>{tarde}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[13px] text-tx3">
            As concluídas são da semana escolhida. As atrasadas são sempre as de agora. Concluída mostra a baixa no gestão, não a qualidade da entrega.
          </p>

          {linhas.map((l) => <Pessoa key={l.pessoa_id} l={l} hoje={hoje} />)}
        </>
      )}
    </div>
  );
}

function Pessoa({ l, hoje }: { l: Linha; hoje: string }) {
  const lote = baixaEmLote(l.concluidas);
  return (
    <section id={`p-${l.pessoa_id}`} className="mt-10 scroll-mt-6" aria-labelledby={`h-${l.pessoa_id}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id={`h-${l.pessoa_id}`} className="text-[20px] font-semibold tracking-tight">{l.nome}</h2>
        <Link href={`/hoje?pessoa=${l.pessoa_id}`} className="text-sm text-tx2 hover:text-tx hover:underline">Abrir o dia de {l.nome.split(" ")[0]}</Link>
      </div>

      <Bloco titulo="Atrasadas agora" n={l.atrasadas.length} vazio="Nada em atraso.">
        {l.atrasadas.map((t) => (
          <Tarefa key={t.id} t={t}>
            {t.repetida && <span className="chip bg-panel2 text-tx2">repetida</span>}
            <span className="chip bg-dangerbg text-danger">{descreverPrazo(t.prazo, hoje).texto}</span>
            <span className="mono text-xs text-tx3">{ddmm(t.prazo)}</span>
          </Tarefa>
        ))}
      </Bloco>

      <Bloco titulo="Concluídas na semana" n={l.concluidas.length} vazio="Nenhuma conclusão nesta semana."
        aviso={lote ? `${lote.n} baixas em até 10 minutos, a partir de ${dataHoraSP(lote.quando)}. Pode ser baixa em lote: vale confirmar quando o trabalho foi feito.` : null}>
        {l.concluidas.map((t) => {
          const d = atraso(t);
          return (
            <Tarefa key={`${t.id}-${t.etapa ?? ""}`} t={t}>
              {d > 0
                ? <span className="chip bg-dangerbg text-danger">{d === 1 ? "1 dia depois" : `${d} dias depois`}</span>
                : <span className={`chip ${t.prazo ? "bg-okbg text-ok" : "bg-panel2 text-tx2"}`}>{t.prazo ? "no prazo" : "sem prazo"}</span>}
              <span className="mono text-xs text-tx3">{dataHoraSP(t.concluida_em)}{t.por ? ` · baixa de ${t.por}` : ""}</span>
            </Tarefa>
          );
        })}
      </Bloco>
    </section>
  );
}

function Bloco({ titulo, n, vazio, aviso = null, children }: { titulo: string; n: number; vazio: string; aviso?: string | null; children: React.ReactNode }) {
  return (
    <details open className="mt-4">
      <summary className="cursor-pointer select-none text-[15px] font-medium">{titulo} <span className="mono ml-1 text-sm font-normal text-tx3">{n}</span></summary>
      {aviso && <p className="mt-2 rounded-lg bg-panel2 px-3 py-2 text-[13px] text-tx2">{aviso}</p>}
      {n === 0 ? <p className="mt-2 text-sm text-tx2">{vazio}</p> : <ul className="panel mt-3 divide-y divide-[var(--line)]">{children}</ul>}
    </details>
  );
}

function Tarefa({ t, children }: { t: Item; children: React.ReactNode }) {
  const detalhe = [t.cliente ?? "Interna", t.etapa && `etapa: ${t.etapa}`, t.reuniao && "reunião"].filter(Boolean).join(" · ");
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <div className="min-w-0 flex-1 basis-72">
        <p className="text-sm font-medium leading-snug">{t.titulo}</p>
        <p className="mt-0.5 text-[13px] text-tx2">{detalhe}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </li>
  );
}
