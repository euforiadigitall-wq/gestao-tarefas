"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarRange, Ellipsis, KanbanSquare, Sun, Users, X } from "lucide-react";

export interface AtalhoMais {
  href: string;
  nome: string;
  icone: React.ReactNode;
}

// Barra de abas do celular: quatro atalhos fixos embaixo e um "Mais" com o resto do menu.
// Só aparece abaixo de md; no computador continua a barra lateral.
export function BarraAbas({ extras, rodape }: { extras: AtalhoMais[]; rodape: React.ReactNode }) {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);

  // Fecha a lista quando a pessoa navega.
  useEffect(() => setAberto(false), [caminho]);

  const fixos = [
    { href: "/hoje", nome: "Hoje", icone: <Sun size={20} /> },
    { href: "/agenda", nome: "Agenda", icone: <CalendarRange size={20} /> },
    { href: "/quadro", nome: "Quadro", icone: <KanbanSquare size={20} /> },
    { href: "/clientes", nome: "Clientes", icone: <Users size={20} /> },
  ];
  const noMais = extras.some((e) => caminho.startsWith(e.href));

  const aba = (ativo: boolean) =>
    `flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${ativo ? "font-medium text-tx" : "text-tx3"}`;

  return (
    <>
      {aberto && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Mais opções">
          <button type="button" aria-label="Fechar" className="absolute inset-0 bg-black/50" onClick={() => setAberto(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[78vh] overflow-y-auto rounded-t-2xl border-t border-[var(--line-strong)] bg-[var(--panel)] px-4 pb-[calc(76px+env(safe-area-inset-bottom))] pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="label">Mais</span>
              <button type="button" onClick={() => setAberto(false)} className="btn btn-ghost !h-9 !w-9 !px-0" aria-label="Fechar">
                <X size={16} />
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-2">
              {extras.map((e) => (
                <li key={e.href}>
                  <Link
                    href={e.href}
                    className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3 text-sm ${caminho.startsWith(e.href) ? "border-[var(--line-strong)] bg-panel2 font-medium" : "border-[var(--line)] text-tx2"}`}
                  >
                    {e.icone}
                    {e.nome}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-end">{rodape}</div>
          </div>
        </div>
      )}

      <nav
        aria-label="Atalhos"
        className="fixed inset-x-0 bottom-0 z-50 flex border-t border-[var(--line-strong)] bg-[var(--panel)] pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {fixos.map((f) => (
          <Link key={f.href} href={f.href} aria-current={caminho.startsWith(f.href) ? "page" : undefined} className={aba(caminho.startsWith(f.href))}>
            {f.icone}
            {f.nome}
          </Link>
        ))}
        <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} className={aba(aberto || noMais)}>
          <Ellipsis size={20} />
          Mais
        </button>
      </nav>
    </>
  );
}
