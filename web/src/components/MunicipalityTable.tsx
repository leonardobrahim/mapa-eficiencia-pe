import { useEffect, useMemo, useState } from "react";
import {
  MunicipioRecord,
  QUADRANT_BADGE_CLASSES,
  QUADRANT_ORDER,
  Quadrante,
  formatCurrency,
  formatIdeb,
  formatInteger,
  formatSignedDelta,
} from "../types";

type SortField =
  | "nome_municipio"
  | "regiao"
  | "populacao_referencia"
  | "gasto_per_capita"
  | "nota_ideb"
  | "variacao_ideb"
  | "quadrante";

type SortDirection = "asc" | "desc";

interface MunicipalityTableProps {
  records: MunicipioRecord[];
  allSliceRecords: MunicipioRecord[];
  selectedAno: number;
  selectedEtapa: string;
  selectedQuadrante: Quadrante | "Todos";
  selectedCodIbge: string | null;
  onQuadranteChange: (q: Quadrante | "Todos") => void;
  onRowClick: (codIbge: string) => void;
}

function escapeCsvCell(value: string | number | null): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function MunicipalityTable({
  records,
  allSliceRecords,
  selectedAno,
  selectedEtapa,
  selectedQuadrante,
  selectedCodIbge,
  onQuadranteChange,
  onRowClick,
}: MunicipalityTableProps) {
  const [sortField, setSortField] = useState<SortField>("nota_ideb");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [showAllRows, setShowAllRows] = useState<boolean>(false);

  const pageSize = 20;

  useEffect(() => {
    setCurrentPage(1);
  }, [records, sortField, sortDirection]);

  function handleSort(field: SortField) {
    if (field === sortField) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection(field === "nome_municipio" || field === "regiao" ? "asc" : "desc");
    }
  }

  const sortedRecords = useMemo(() => {
    return [...records].sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];

      if (valA === null && valB === null) return 0;
      if (valA === null) return 1;
      if (valB === null) return -1;

      let comparison = 0;
      if (typeof valA === "string" && typeof valB === "string") {
        comparison = valA.localeCompare(valB, "pt-BR");
      } else {
        comparison = Number(valA) - Number(valB);
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [records, sortField, sortDirection]);

  function handleExportCsv() {
    const headers = [
      "cod_ibge",
      "municipio",
      "mesorregiao",
      "ano",
      "etapa_ensino",
      "populacao_referencia",
      "despesa_liquidada",
      "gasto_per_capita",
      "nota_ideb",
      "meta_ideb",
      "variacao_ideb",
      "quadrante",
    ];
    const lines = [
      headers.join(","),
      ...sortedRecords.map((r) =>
        [
          r.cod_ibge,
          r.nome_municipio,
          r.regiao,
          r.ano,
          r.etapa_ensino,
          r.populacao_referencia,
          r.despesa_liquidada,
          r.gasto_per_capita,
          r.nota_ideb,
          r.meta_ideb,
          r.variacao_ideb,
          r.quadrante,
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];

    // Prefixo BOM UTF-8 garante leitura correta de acentos ao abrir o CSV no Excel.
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const etapaSlug = selectedEtapa.toLowerCase().replace(/\s+/g, "_");
    link.href = url;
    link.download = `mapa_eficiencia_pe_${selectedAno}_${etapaSlug}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function renderSortIndicator(field: SortField) {
    const isActive = sortField === field;
    const isAsc = isActive && sortDirection === "asc";
    const isDesc = isActive && sortDirection === "desc";

    return (
      <span
        aria-hidden="true"
        className="ml-1 inline-flex flex-col align-middle leading-none"
      >
        <svg
          width="8"
          height="5"
          viewBox="0 0 8 5"
          className={isAsc ? "text-[#1D4E89]" : "text-[#CBD5E1]"}
        >
          <path d="M4 0L8 5H0L4 0Z" fill="currentColor" />
        </svg>
        <svg
          width="8"
          height="5"
          viewBox="0 0 8 5"
          className={`mt-0.5 ${isDesc ? "text-[#1D4E89]" : "text-[#CBD5E1]"}`}
        >
          <path d="M4 5L0 0H8L4 5Z" fill="currentColor" />
        </svg>
      </span>
    );
  }

  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / pageSize));
  const visibleRecords = showAllRows
    ? sortedRecords
    : sortedRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const quadrantCounts = useMemo(() => {
    const counts: Record<string, number> = { Todos: allSliceRecords.length };
    for (const q of QUADRANT_ORDER) {
      counts[q] = allSliceRecords.filter((r) => r.quadrante === q).length;
    }
    return counts;
  }, [allSliceRecords]);

  return (
    <section className="rounded border border-[#E2E8F0] bg-[#FFFFFF] p-5">
      <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
            Tabela Comparativa dos Municípios
          </h2>
          <p className="mt-0.5 text-xs text-[#475569]">
            Exibindo {formatInteger(sortedRecords.length)}{" "}
            {sortedRecords.length === 1 ? "município" : "municípios"}. Clique nos
            cabeçalhos para ordenar ou em uma linha para abrir a ficha histórica.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={sortedRecords.length === 0}
          className="cursor-pointer rounded border border-[#1D4E89] bg-[#1D4E89] px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-all hover:bg-[#163C6B] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4E89]/40 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Exportar CSV ({sortedRecords.length})
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
          Filtrar:
        </span>
        {(["Todos", ...QUADRANT_ORDER] as const).map((q) => {
          const active = selectedQuadrante === q;
          return (
            <button
              key={q}
              type="button"
              aria-pressed={active}
              onClick={() => onQuadranteChange(q)}
              className={`cursor-pointer rounded border px-2.5 py-1 text-xs font-semibold tabular-nums transition-all active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4E89]/40 ${
                active
                  ? "border-[#1D4E89] bg-[#1D4E89] text-white shadow-xs"
                  : "border-[#CBD5E1] bg-white text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.05)] hover:border-[#1D4E89] hover:bg-[#F8FAFC] hover:text-[#1D4E89]"
              }`}
            >
              {q} ({quadrantCounts[q] ?? 0})
            </button>
          );
        })}
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
              <th className="px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => handleSort("nome_municipio")}
                  className="cursor-pointer hover:text-[#0F172A]"
                >
                  Município{renderSortIndicator("nome_municipio")}
                </button>
              </th>
              <th className="px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => handleSort("regiao")}
                  className="cursor-pointer hover:text-[#0F172A]"
                >
                  Mesorregião{renderSortIndicator("regiao")}
                </button>
              </th>
              <th className="px-3 py-2.5 text-right">
                <button
                  type="button"
                  onClick={() => handleSort("populacao_referencia")}
                  className="cursor-pointer hover:text-[#0F172A]"
                >
                  População{renderSortIndicator("populacao_referencia")}
                </button>
              </th>
              <th className="px-3 py-2.5 text-right">
                <button
                  type="button"
                  onClick={() => handleSort("gasto_per_capita")}
                  className="cursor-pointer hover:text-[#0F172A]"
                >
                  Gasto / hab.{renderSortIndicator("gasto_per_capita")}
                </button>
              </th>
              <th className="px-3 py-2.5 text-right">
                <button
                  type="button"
                  onClick={() => handleSort("nota_ideb")}
                  className="cursor-pointer hover:text-[#0F172A]"
                >
                  IDEB{renderSortIndicator("nota_ideb")}
                </button>
              </th>
              <th className="px-3 py-2.5 text-right">
                <button
                  type="button"
                  onClick={() => handleSort("variacao_ideb")}
                  className="cursor-pointer hover:text-[#0F172A]"
                >
                  Var. ciclo{renderSortIndicator("variacao_ideb")}
                </button>
              </th>
              <th className="px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => handleSort("quadrante")}
                  className="cursor-pointer hover:text-[#0F172A]"
                >
                  Quadrante{renderSortIndicator("quadrante")}
                </button>
              </th>
              <th className="px-3 py-2.5 text-right">Ficha</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {visibleRecords.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-3 py-8 text-center text-sm text-[#64748B]">
                  Nenhum município encontrado para os filtros selecionados.
                </td>
              </tr>
            ) : (
              visibleRecords.map((item) => {
                const isSelected = selectedCodIbge === item.cod_ibge;
                const deltaColor =
                  item.variacao_ideb === null
                    ? "text-[#94A3B8]"
                    : item.variacao_ideb > 0
                      ? "text-[#2E7D5B]"
                      : item.variacao_ideb < 0
                        ? "text-[#B84A39]"
                        : "text-[#475569]";

                return (
                  <tr
                    key={item.cod_ibge}
                    onClick={() => onRowClick(item.cod_ibge)}
                    className={`group cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#1D4E89]/10"
                        : "hover:bg-[#F1F5F9]/80"
                    }`}
                  >
                    <td className="px-3 py-2.5 font-medium text-[#0F172A] group-hover:text-[#1D4E89]">
                      {item.nome_municipio}
                    </td>
                    <td className="px-3 py-2.5 text-[#475569]">{item.regiao}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#475569]">
                      {formatInteger(item.populacao_referencia)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium tabular-nums text-[#0F172A]">
                      {formatCurrency(item.gasto_per_capita)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-[#1D4E89]">
                      {formatIdeb(item.nota_ideb)}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-medium tabular-nums ${deltaColor}`}
                    >
                      {formatSignedDelta(item.variacao_ideb)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${QUADRANT_BADGE_CLASSES[item.quadrante]}`}
                      >
                        {item.quadrante}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="inline-block rounded border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#475569] transition-colors group-hover:border-[#1D4E89] group-hover:text-[#1D4E89]">
                        Abrir ›
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {sortedRecords.length > pageSize && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3 text-xs text-[#475569]">
          <span className="tabular-nums">
            {showAllRows
              ? `Mostrando todos os ${formatInteger(sortedRecords.length)} municípios`
              : `Mostrando ${(currentPage - 1) * pageSize + 1} a ${Math.min(
                  currentPage * pageSize,
                  sortedRecords.length
                )} de ${formatInteger(sortedRecords.length)} municípios`}
          </span>

          <div className="flex items-center gap-2">
            {!showAllRows && (
              <>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="cursor-pointer rounded border border-[#CBD5E1] bg-white px-2.5 py-1 font-semibold text-[#334155] shadow-[0_1px_1px_rgba(15,23,42,0.04)] transition-colors hover:border-[#1D4E89] hover:text-[#1D4E89] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Anterior
                </button>
                <span className="px-1 font-medium tabular-nums text-[#0F172A]">
                  Página {currentPage} de {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="cursor-pointer rounded border border-[#CBD5E1] bg-white px-2.5 py-1 font-semibold text-[#334155] shadow-[0_1px_1px_rgba(15,23,42,0.04)] transition-colors hover:border-[#1D4E89] hover:text-[#1D4E89] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Próxima
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowAllRows((prev) => !prev)}
              className="cursor-pointer rounded border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 font-semibold text-[#334155] transition-colors hover:border-[#94A3B8] hover:bg-white hover:text-[#0F172A]"
            >
              {showAllRows ? "Paginar (20)" : "Ver todos"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
