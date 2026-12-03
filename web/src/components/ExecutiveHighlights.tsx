import { useMemo, useState } from "react";
import {
  BenchmarkRecord,
  MunicipioRecord,
  PopulationBand,
  QUADRANT_COLORS,
  QUADRANT_ORDER,
  computeMedian,
  formatCurrency,
  formatIdeb,
  formatInteger,
  matchesPopulationBand,
} from "../types";

interface ExecutiveHighlightsProps {
  records: MunicipioRecord[];
  allMunicipios: MunicipioRecord[];
  anos: number[];
  selectedAno: number;
  selectedEtapa: string;
  selectedRegiao: string;
  selectedPorte: PopulationBand;
  benchmark: BenchmarkRecord | undefined;
  onAnoChange: (ano: number) => void;
  onSelectMunicipio: (codIbge: string) => void;
}

export function ExecutiveHighlights({
  records,
  allMunicipios,
  anos,
  selectedAno,
  selectedEtapa,
  selectedRegiao,
  selectedPorte,
  benchmark,
  onAnoChange,
  onSelectMunicipio,
}: ExecutiveHighlightsProps) {
  const [mode, setMode] = useState<"atencao" | "eficiencia">("atencao");

  // Conta em quantos ciclos cada municipio apareceu em cada quadrante na etapa atual
  const streakMap = useMemo(() => {
    const map = new Map<string, { alerta: number; eficiencia: number }>();
    for (const m of allMunicipios) {
      if (m.etapa_ensino !== selectedEtapa) continue;
      const entry = map.get(m.cod_ibge) ?? { alerta: 0, eficiencia: 0 };
      if (m.quadrante === "Alerta de Ineficiência") entry.alerta += 1;
      if (m.quadrante === "Alta Eficiência") entry.eficiencia += 1;
      map.set(m.cod_ibge, entry);
    }
    return map;
  }, [allMunicipios, selectedEtapa]);

  const priorityList = useMemo(() => {
    if (mode === "atencao") {
      return [...records]
        .filter((r) => r.quadrante === "Alerta de Ineficiência")
        .sort((a, b) => b.gasto_per_capita - a.gasto_per_capita)
        .slice(0, 5);
    }
    return [...records]
      .filter((r) => r.quadrante === "Alta Eficiência")
      .sort((a, b) => b.nota_ideb - a.nota_ideb || a.gasto_per_capita - b.gasto_per_capita)
      .slice(0, 5);
  }, [records, mode]);

  const cycleSummaries = useMemo(() => {
    return anos.map((ano) => {
      const slice = allMunicipios.filter((m) => {
        if (m.ano !== ano || m.etapa_ensino !== selectedEtapa) return false;
        if (selectedRegiao !== "Todas" && m.regiao !== selectedRegiao) return false;
        if (!matchesPopulationBand(m.populacao_referencia, selectedPorte)) return false;
        return true;
      });
      const n = slice.length;
      const avgIdeb =
        n > 0 ? slice.reduce((acc, item) => acc + item.nota_ideb, 0) / n : null;
      const medGasto =
        n > 0 ? computeMedian(slice.map((item) => item.gasto_per_capita)) : null;
      const alertas = slice.filter((m) => m.quadrante === "Alerta de Ineficiência").length;
      return { ano, n, avgIdeb, medGasto, alertas };
    });
  }, [anos, allMunicipios, selectedEtapa, selectedRegiao, selectedPorte]);

  const quadrantShare = useMemo(() => {
    const total = records.length;
    return QUADRANT_ORDER.map((q) => {
      const count = records.filter((r) => r.quadrante === q).length;
      const pct = total > 0 ? (100 * count) / total : 0;
      return { quadrante: q, count, pct };
    });
  }, [records]);

  const medianaGasto = benchmark?.mediana_estadual_gasto ?? 0;
  const mediaIdeb = benchmark?.media_estadual_ideb ?? 0;

  return (
    <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
      <div className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              {mode === "atencao"
                ? "Municípios que pedem atenção"
                : "Municípios referência em eficiência"}
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {mode === "atencao"
                ? "Maior gasto por habitante com IDEB abaixo da média estadual. Clique para abrir a ficha."
                : "Maiores notas do IDEB com gasto por habitante abaixo da média estadual. Clique para abrir a ficha."}
            </p>
          </div>

          <div className="inline-flex self-start rounded-full border border-[#E2E8F0] bg-[#F1F5F9] p-0.5 sm:self-auto">
            <button
              type="button"
              aria-pressed={mode === "atencao"}
              onClick={() => setMode("atencao")}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                mode === "atencao"
                  ? "bg-white text-[#A83B2B] shadow-xs"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              Pedem atenção
            </button>
            <button
              type="button"
              aria-pressed={mode === "eficiencia"}
              onClick={() => setMode("eficiencia")}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                mode === "eficiencia"
                  ? "bg-white text-[#1E6648] shadow-xs"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              Alta eficiência
            </button>
          </div>
        </div>

        <ul className="mt-4 flex-1 divide-y divide-[#F1F5F9]">
          {priorityList.length === 0 ? (
            <li className="py-8 text-center text-xs text-[#64748B]">
              Nenhum município neste quadrante para os filtros selecionados.
            </li>
          ) : (
            priorityList.map((item) => {
              const streaks = streakMap.get(item.cod_ibge);
              const ratioMediana =
                medianaGasto > 0 ? item.gasto_per_capita / medianaGasto : 1;

              const badgeText =
                mode === "atencao"
                  ? streaks && streaks.alerta >= 2
                    ? `Em alerta em ${streaks.alerta} de 4 ciclos`
                    : `Gasto ${ratioMediana.toFixed(1).replace(".", ",")}x a mediana PE`
                  : streaks && streaks.eficiencia >= 2
                    ? `Alta eficiência em ${streaks.eficiencia} de 4 ciclos`
                    : `${item.ranking_ideb}º melhor IDEB do estado`;

              const diagText =
                mode === "atencao"
                  ? `IDEB ${formatIdeb(item.nota_ideb)} (média PE: ${formatIdeb(mediaIdeb)})`
                  : `Gasto ${formatCurrency(item.gasto_per_capita)} (mediana PE: ${formatCurrency(medianaGasto)})`;

              return (
                <li key={item.cod_ibge}>
                  <button
                    type="button"
                    onClick={() => onSelectMunicipio(item.cod_ibge)}
                    className="group grid w-full cursor-pointer grid-cols-1 items-center gap-2 rounded-xl px-3 py-3 text-left transition-colors hover:bg-[#F8FAFC] sm:grid-cols-12"
                  >
                    <div className="sm:col-span-5">
                      <p className="text-sm font-semibold text-[#0F172A] group-hover:text-[#1D4E89]">
                        {item.nome_municipio}
                      </p>
                      <span
                        className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          mode === "atencao"
                            ? "bg-[#FCEEEE] text-[#A83B2B]"
                            : "bg-[#EBF7F1] text-[#1E6648]"
                        }`}
                      >
                        {badgeText}
                      </span>
                    </div>

                    <div className="sm:col-span-4">
                      <p className="text-[11px] text-[#64748B]">
                        {item.regiao} · {formatInteger(item.populacao_referencia)} hab.
                      </p>
                      <p className="mt-0.5 text-xs font-medium tabular-nums text-[#334155]">
                        {diagText}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:col-span-3 sm:justify-end">
                      <div className="text-left tabular-nums sm:text-right">
                        <p
                          className={`text-sm font-bold ${
                            mode === "atencao"
                              ? "text-[#B84A39]"
                              : "text-[#2E7D5B]"
                          }`}
                        >
                          {mode === "atencao"
                            ? formatCurrency(item.gasto_per_capita)
                            : `IDEB ${formatIdeb(item.nota_ideb)}`}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {mode === "atencao" ? "por habitante" : "rede municipal"}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="text-base font-semibold text-[#CBD5E1] transition-colors group-hover:text-[#1D4E89]"
                      >
                        ›
                      </span>
                    </div>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>

      <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-4">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">
            Panorama por ciclo
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Clique em um ano para alternar o painel ({selectedEtapa}).
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {cycleSummaries.map((cycle) => {
              const active = cycle.ano === selectedAno;
              return (
                <button
                  key={cycle.ano}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onAnoChange(cycle.ano)}
                  className={`cursor-pointer rounded-xl border p-3 text-left transition-all ${
                    active
                      ? "border-[#0F172A] bg-[#F8FAFC] shadow-xs"
                      : "border-[#E5E7EB] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tabular-nums text-[#0F172A]">
                      {cycle.ano}
                    </span>
                    <span className="text-[11px] tabular-nums text-[#64748B]">
                      {cycle.n} mun.
                    </span>
                  </div>
                  <p className="mt-1.5 text-lg font-bold tabular-nums text-[#1D4E89]">
                    {cycle.avgIdeb !== null ? formatIdeb(cycle.avgIdeb) : "—"}
                  </p>
                  <p className="text-[11px] tabular-nums text-[#64748B]">
                    {cycle.medGasto !== null
                      ? `Med. ${formatCurrency(cycle.medGasto)}`
                      : "Sem dados"}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 border-t border-[#F1F5F9] pt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#334155]">
              Distribuição dos quadrantes ({selectedAno})
            </span>
            <span className="tabular-nums text-[#64748B]">
              {records.length} mun.
            </span>
          </div>
          <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
            {quadrantShare.map((item) => (
              <div
                key={item.quadrante}
                title={`${item.quadrante}: ${item.count} (${item.pct.toFixed(1)}%)`}
                style={{
                  width: `${item.pct}%`,
                  backgroundColor: QUADRANT_COLORS[item.quadrante],
                }}
              />
            ))}
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-[#475569] tabular-nums">
            {quadrantShare.map((item) => (
              <div key={item.quadrante} className="flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: QUADRANT_COLORS[item.quadrante] }}
                  />
                  <span className="truncate">
                    {item.quadrante
                      .replace("Alto Investimento / Alto Retorno", "Alto Inv. / Ret.")
                      .replace("Baixo Investimento / Baixo Retorno", "Baixo Inv. / Ret.")}
                  </span>
                </span>
                <strong className="text-[#0F172A]">{item.count}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
