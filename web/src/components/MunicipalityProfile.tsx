import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BenchmarkRecord,
  MunicipioRecord,
  QUADRANT_BADGE_CLASSES,
  formatCurrency,
  formatIdeb,
  formatInteger,
  formatSignedDelta,
  formatSignedPercent,
} from "../types";

interface MunicipalityProfileProps {
  codIbge: string | null;
  allMunicipios: MunicipioRecord[];
  benchmarks: BenchmarkRecord[];
  selectedAno: number;
  selectedEtapa: string;
  onClose: () => void;
}

interface ChartPoint {
  ano: number;
  notaMunicipio: number | null;
  mediaEstadualIdeb: number | null;
  gastoMunicipio: number | null;
  medianaEstadualGasto: number | null;
}

function formatMillions(value: number): string {
  const millions = value / 1_000_000;
  return `R$ ${millions.toFixed(1).replace(".", ",")} mi`;
}

export function MunicipalityProfile({
  codIbge,
  allMunicipios,
  benchmarks,
  selectedAno,
  selectedEtapa,
  onClose,
}: MunicipalityProfileProps) {
  const [etapaDrawer, setEtapaDrawer] = useState<string>(selectedEtapa);

  useEffect(() => {
    setEtapaDrawer(selectedEtapa);
  }, [selectedEtapa, codIbge]);

  useEffect(() => {
    if (!codIbge) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [codIbge, onClose]);

  const cityAllRecords = useMemo(() => {
    if (!codIbge) return [];
    return allMunicipios.filter((m) => m.cod_ibge === codIbge);
  }, [codIbge, allMunicipios]);

  const history = useMemo(() => {
    return cityAllRecords
      .filter((m) => m.etapa_ensino === etapaDrawer)
      .sort((a, b) => a.ano - b.ano);
  }, [cityAllRecords, etapaDrawer]);

  const activeRecord = useMemo(() => {
    return (
      history.find((h) => h.ano === selectedAno) ??
      history[history.length - 1] ??
      null
    );
  }, [history, selectedAno]);

  const activeBenchmark = useMemo(() => {
    if (!activeRecord) return undefined;
    return benchmarks.find(
      (b) => b.ano === activeRecord.ano && b.etapa_ensino === etapaDrawer
    );
  }, [benchmarks, activeRecord, etapaDrawer]);

  const chartData: ChartPoint[] = useMemo(() => {
    const anos = [2019, 2021, 2023, 2025];
    return anos.map((ano) => {
      const rec = history.find((h) => h.ano === ano);
      const bench = benchmarks.find(
        (b) => b.ano === ano && b.etapa_ensino === etapaDrawer
      );
      return {
        ano,
        notaMunicipio: rec ? rec.nota_ideb : null,
        mediaEstadualIdeb: bench ? bench.media_estadual_ideb : null,
        gastoMunicipio: rec ? rec.gasto_per_capita : null,
        medianaEstadualGasto: bench ? bench.mediana_estadual_gasto : null,
      };
    });
  }, [history, benchmarks, etapaDrawer]);

  if (!codIbge || cityAllRecords.length === 0) return null;

  const nomeMunicipio = cityAllRecords[0].nome_municipio;
  const regiao = cityAllRecords[0].regiao;

  const firstCycle = history[0] ?? null;
  const lastCycle = history[history.length - 1] ?? null;
  const hasSpan = firstCycle && lastCycle && firstCycle.ano !== lastCycle.ano;
  const deltaNotaTotal = hasSpan
    ? Number((lastCycle.nota_ideb - firstCycle.nota_ideb).toFixed(2))
    : null;
  const deltaGastoPct =
    hasSpan && firstCycle.gasto_per_capita > 0
      ? ((lastCycle.gasto_per_capita - firstCycle.gasto_per_capita) /
          firstCycle.gasto_per_capita) *
        100
      : null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#0F172A]/25"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha do município ${nomeMunicipio}`}
    >
      <aside
        className="flex h-full w-full max-w-xl flex-col border-l border-[#E2E8F0] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] px-6 py-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4E89]">
              Ficha do Município · {regiao}
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-[#0F172A]">
              {nomeMunicipio}
            </h2>
            <p className="mt-0.5 text-xs tabular-nums text-[#64748B]">
              Código IBGE {codIbge}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.05)] transition-all hover:border-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A] active:translate-y-px"
          >
            Fechar (Esc)
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
              Etapa analisada
            </span>
            <div className="inline-flex rounded border border-[#CBD5E1] bg-[#F1F5F9] p-0.5">
              {["Anos Iniciais", "Anos Finais"].map((etapa) => {
                const active = etapa === etapaDrawer;
                return (
                  <button
                    key={etapa}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setEtapaDrawer(etapa)}
                    className={`cursor-pointer rounded px-3 py-1 text-xs font-semibold transition-all ${
                      active
                        ? "bg-[#1D4E89] text-white shadow-xs"
                        : "text-[#334155] hover:bg-white hover:text-[#0F172A]"
                    }`}
                  >
                    {etapa}
                  </button>
                );
              })}
            </div>
          </div>

          {!activeRecord ? (
            <div className="rounded border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm text-[#475569]">
              Não há registros com nota municipal e despesa declarada para{" "}
              <strong>{nomeMunicipio}</strong> em <strong>{etapaDrawer}</strong>.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                    IDEB ({activeRecord.ano})
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-[#1D4E89]">
                    {formatIdeb(activeRecord.nota_ideb)}
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-[#64748B]">
                    Ranking PE: {activeRecord.ranking_ideb}º de{" "}
                    {activeBenchmark?.total_municipios ?? "—"}
                  </p>
                </div>

                <div className="rounded border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                    Gasto / hab. ({activeRecord.ano})
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F172A]">
                    {formatCurrency(activeRecord.gasto_per_capita)}
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-[#64748B]">
                    Ranking gasto: {activeRecord.ranking_gasto_per_capita}º de{" "}
                    {activeBenchmark?.total_municipios ?? "—"}
                  </p>
                </div>

                <div className="rounded border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                    População e Despesa ({activeRecord.ano})
                  </p>
                  <p className="mt-1 text-base font-bold tabular-nums text-[#0F172A]">
                    {formatInteger(activeRecord.populacao_referencia)} hab.
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-[#64748B]">
                    Total liquidado: {formatMillions(activeRecord.despesa_liquidada)}
                  </p>
                </div>

                <div className="rounded border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                    {hasSpan
                      ? `Trajetória (${firstCycle.ano} a ${lastCycle.ano})`
                      : "Quadrante atual"}
                  </p>
                  <p
                    className={`mt-1 text-base font-bold tabular-nums ${
                      deltaNotaTotal === null
                        ? "text-[#0F172A]"
                        : deltaNotaTotal > 0
                          ? "text-[#2E7D5B]"
                          : deltaNotaTotal < 0
                            ? "text-[#B84A39]"
                            : "text-[#0F172A]"
                    }`}
                  >
                    {deltaNotaTotal !== null
                      ? `${formatSignedDelta(deltaNotaTotal)} pts no IDEB`
                      : activeRecord.quadrante}
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-[#64748B]">
                    {deltaGastoPct !== null
                      ? `Gasto / hab.: ${formatSignedPercent(deltaGastoPct)}`
                      : "Apenas 1 ciclo disponível"}
                  </p>
                </div>
              </div>

              <div className="rounded border border-[#E2E8F0] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                    Evolução da Nota IDEB (2019 a 2025)
                  </h3>
                  <div className="flex items-center gap-3 text-[11px] text-[#475569]">
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-block h-0.5 w-3 bg-[#1D4E89]" />
                      Município
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-block h-0.5 w-3 border-t border-dashed border-[#64748B]" />
                      Média PE
                    </span>
                  </div>
                </div>
                <div className="mt-3 h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chartData}
                      margin={{ top: 8, right: 14, bottom: 4, left: -12 }}
                    >
                      <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="ano"
                        tick={{ fontSize: 11, fill: "#475569" }}
                        stroke="#CBD5E1"
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        tickFormatter={(v: number) => v.toFixed(1).replace(".", ",")}
                        tick={{ fontSize: 11, fill: "#475569" }}
                        stroke="#CBD5E1"
                      />
                      <Tooltip
                        formatter={(value: unknown, name: string) => [
                          value !== null && value !== undefined
                            ? formatIdeb(Number(value))
                            : "Sem dado",
                          name === "notaMunicipio" ? nomeMunicipio : "Média PE",
                        ]}
                        contentStyle={{
                          borderRadius: 4,
                          borderColor: "#CBD5E1",
                          fontSize: 12,
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="mediaEstadualIdeb"
                        stroke="#94A3B8"
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                        dot={false}
                        connectNulls
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="notaMunicipio"
                        stroke="#1D4E89"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: "#1D4E89", stroke: "#FFFFFF", strokeWidth: 1.5 }}
                        connectNulls
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded border border-[#E2E8F0] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                    Evolução do Gasto per Capita (2019 a 2025)
                  </h3>
                  <div className="flex items-center gap-3 text-[11px] text-[#475569]">
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-block h-0.5 w-3 bg-[#B84A39]" />
                      Município
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-block h-0.5 w-3 border-t border-dashed border-[#64748B]" />
                      Mediana PE
                    </span>
                  </div>
                </div>
                <div className="mt-3 h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chartData}
                      margin={{ top: 8, right: 14, bottom: 4, left: 6 }}
                    >
                      <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="ano"
                        tick={{ fontSize: 11, fill: "#475569" }}
                        stroke="#CBD5E1"
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        tickFormatter={(v: number) => `R$ ${formatInteger(v)}`}
                        tick={{ fontSize: 11, fill: "#475569" }}
                        stroke="#CBD5E1"
                      />
                      <Tooltip
                        formatter={(value: unknown, name: string) => [
                          value !== null && value !== undefined
                            ? formatCurrency(Number(value))
                            : "Sem dado",
                          name === "gastoMunicipio" ? nomeMunicipio : "Mediana PE",
                        ]}
                        contentStyle={{
                          borderRadius: 4,
                          borderColor: "#CBD5E1",
                          fontSize: 12,
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="medianaEstadualGasto"
                        stroke="#94A3B8"
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                        dot={false}
                        connectNulls
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="gastoMunicipio"
                        stroke="#B84A39"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: "#B84A39", stroke: "#FFFFFF", strokeWidth: 1.5 }}
                        connectNulls
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                  Histórico por Ciclo
                </h3>
                <div className="mt-2 overflow-hidden rounded border border-[#E2E8F0]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                        <th className="px-3 py-2">Ano</th>
                        <th className="px-3 py-2 text-right">Gasto / hab.</th>
                        <th className="px-3 py-2 text-right">IDEB</th>
                        <th className="px-3 py-2">Quadrante</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {history.map((item) => {
                        const isSelectedYear = item.ano === selectedAno;
                        return (
                          <tr
                            key={item.ano}
                            className={isSelectedYear ? "bg-[#1D4E89]/5" : "bg-white"}
                          >
                            <td className="px-3 py-2 font-semibold tabular-nums text-[#0F172A]">
                              {item.ano}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums text-[#0F172A]">
                              {formatCurrency(item.gasto_per_capita)}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold tabular-nums text-[#1D4E89]">
                              {formatIdeb(item.nota_ideb)}
                            </td>
                            <td className="px-3 py-2">
                              <span
                                className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium ${QUADRANT_BADGE_CLASSES[item.quadrante]}`}
                              >
                                {item.quadrante}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
