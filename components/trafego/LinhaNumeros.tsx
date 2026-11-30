"use client";

import { useTransition } from "react";
import { salvarSemana } from "@/app/(app)/trafego/actions";

export const COLUNAS = "grid grid-cols-[minmax(150px,1.5fr)_100px_90px_90px_110px_80px_110px_100px_80px_130px_90px] items-center gap-2";

export interface DadosLinha {
  contaId: string; frenteId: string | null; semana: string; rotulo: string; sub: string | null; funil: string;
  preco: string; meta: string; investimento: string; vendas: string; criativos: string;
  cpa: string; cpaVar: { texto: string; pior: boolean | null } | null;
  roas: string; roasVar: { texto: string; pior: boolean | null } | null;
  contagem: boolean; semNumeroRotulo: string | null;
  cor: "verde" | "amarelo" | "vermelho" | null; corRotulo: string; manual: string; autoRotulo: string;
  ultima: string; velha: boolean; pode: boolean; principal: boolean;
}

const CLASSE_COR = { verde: "bg-okbg text-ok", amarelo: "bg-goldbg text-gold", vermelho: "bg-dangerbg text-danger" };
const celula = "h-8 w-full rounded-md border border-line bg-panel px-2 text-right text-sm";

function Var({ v }: { v: { texto: string; pior: boolean | null } | null }) {
  if (!v) return null;
  const cls = v.pior === null ? "text-tx3" : v.pior ? "text-danger" : "text-ok";
  return <span className={`ml-1 text-[11px] ${cls}`}>{v.texto}</span>;
}

export function LinhaNumeros({ d }: { d: DadosLinha }) {
  const [pendente, comecar] = useTransition();
  const enviar = (form: HTMLFormElement) => {
    const dados = new FormData(form);
    comecar(async () => { await salvarSemana(dados); });
  };
  // Salva ao sair do campo, só se o valor mudou
  const aoSair = (e: React.FocusEvent<HTMLFormElement>) => {
    const el = e.target as unknown as HTMLInputElement;
    if (el.tagName === "INPUT" && el.value !== el.defaultValue) { el.defaultValue = el.value; enviar(e.currentTarget); }
  };
  const aoMudar = (e: React.ChangeEvent<HTMLFormElement>) => {
    if ((e.target as unknown as HTMLElement).tagName === "SELECT") enviar(e.currentTarget);
  };
  const campo = (nome: string, valor: string, rotulo: string) =>
    d.pode
      ? <input name={nome} inputMode="decimal" defaultValue={valor} aria-label={`${rotulo} de ${d.rotulo}`} className={celula} />
      : <span className="mono block text-right text-sm">{valor || "–"}</span>;
  const na = <span className="block text-right text-tx3" title="Não se aplica a este funil">–</span>;

  return (
    <form onBlur={aoSair} onChange={aoMudar} onSubmit={(e) => { e.preventDefault(); enviar(e.currentTarget); }} className={`${COLUNAS} px-3 py-2`}>
      <input type="hidden" name="conta" value={d.contaId} />
      <input type="hidden" name="frente" value={d.frenteId ?? ""} />
      <input type="hidden" name="semana" value={d.semana} />
      <div className="min-w-0">
        <span className={`block truncate text-sm ${d.principal ? "font-medium" : "pl-3 text-tx2"}`}>{d.rotulo}</span>
        {d.sub && <span className="block truncate text-xs text-tx3">{d.sub}</span>}
      </div>
      <span className="text-sm text-tx2">{d.funil}</span>
      <span className="mono block text-right text-sm">{d.contagem ? "–" : d.preco}</span>
      <span className="mono block text-right text-sm">{d.meta}</span>
      {campo("investimento", d.investimento, "Investimento")}
      {campo("vendas", d.vendas, d.contagem ? "Quantidade" : "Vendas")}
      <span className="mono block text-right text-sm">
        {d.semNumeroRotulo ? <span className="text-danger">{d.semNumeroRotulo}</span> : d.cpa}<Var v={d.cpaVar} />
      </span>
      <span className="mono block text-right text-sm">{d.contagem ? "–" : d.roas}{d.contagem ? null : <Var v={d.roasVar} />}</span>
      {campo("criativos", d.criativos, "Criativos")}
      {d.pode ? (
        <select name="semaforo" defaultValue={d.manual} aria-label={`Semáforo de ${d.rotulo}`}
          className={`h-8 rounded-md border border-line px-1.5 text-xs ${d.cor ? CLASSE_COR[d.cor] : "bg-panel text-tx3"}`}>
          <option value="">{d.autoRotulo}</option>
          <option value="verde">Verde</option><option value="amarelo">Amarelo</option><option value="vermelho">Vermelho</option>
        </select>
      ) : (
        <span className={`chip ${d.cor ? CLASSE_COR[d.cor] : "bg-panel2 text-tx3"}`}>{d.corRotulo}{d.manual ? " · manual" : ""}</span>
      )}
      <span className={`text-xs ${d.velha ? "text-danger" : "text-tx3"}`} aria-live="polite">{pendente ? "Salvando…" : d.ultima}</span>
    </form>
  );
}
