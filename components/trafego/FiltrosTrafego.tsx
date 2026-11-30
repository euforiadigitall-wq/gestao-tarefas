"use client";

import { useRouter, useSearchParams } from "next/navigation";

interface Opcao { id: string; nome: string }
const sel = "h-9 rounded-lg border border-line bg-panel px-2.5 text-sm";

export function FiltrosTrafego({ gestores, contas, funis }: { gestores: Opcao[]; contas: Opcao[]; funis: Opcao[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const mudar = (chave: string, valor: string) => {
    const p = new URLSearchParams(params.toString());
    if (valor) p.set(chave, valor); else p.delete(chave);
    router.push(`/trafego${p.size ? `?${p}` : ""}`);
  };
  const v = (k: string) => params.get(k) ?? "";
  const campo = (rotulo: string, chave: string, opcoes: Opcao[], todos = "Todos") => (
    <label className="block">
      <span className="label block !text-[10px]">{rotulo}</span>
      <select value={v(chave)} onChange={(e) => mudar(chave, e.target.value)} className={sel}>
        <option value="">{todos}</option>
        {opcoes.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
      </select>
    </label>
  );
  return (
    <div className="flex flex-wrap items-end gap-3">
      {campo("Gestor", "gestor", [...gestores, { id: "sem", nome: "Sem gestor" }])}
      {campo("Cliente", "conta", contas)}
      {campo("Funil", "funil", funis)}
      {campo("Semáforo", "cor", [{ id: "verde", nome: "Verde" }, { id: "amarelo", nome: "Amarelo" }, { id: "vermelho", nome: "Vermelho" }, { id: "sem", nome: "Sem dado" }])}
      <label className="block">
        <span className="label block !text-[10px]">Ordenar por</span>
        <select value={v("ordem") || "semaforo"} onChange={(e) => mudar("ordem", e.target.value === "semaforo" ? "" : e.target.value)} className={sel}>
          <option value="semaforo">Semáforo</option><option value="conta">Conta</option><option value="atualizacao">Última atualização</option>
        </select>
      </label>
      <label className="flex h-9 items-center gap-2 text-sm">
        <input type="checkbox" checked={v("pend") === "1"} onChange={(e) => mudar("pend", e.target.checked ? "1" : "")} />
        Sem número nesta semana
      </label>
      {params.size > 0 && (
        <button type="button" onClick={() => router.push(params.get("semana") ? `/trafego?semana=${params.get("semana")}` : "/trafego")} className="btn btn-ghost">Limpar filtros</button>
      )}
    </div>
  );
}
