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
  SubfuncaoRecord,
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
  subfuncoes: Record<string, SubfuncaoRecord>;
  selectedAno: number;
  selectedEtapa: string;
  deflateIpca: boolean;
  onCompareWithCity: (codIbge: string) => void;
  onCopyLink: () => void;
  linkCopied: boolean;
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
  subfuncoes,
  selectedAno,
  selectedEtapa,
  deflateIpca,
  onCompareWithCity,
  onCopyLink,
  linkCopied,
  onClose,
}: MunicipalityProfileProps) {
  const [etapaDrawer, setEtapaDrawer] = useState<string>(selectedEtapa);

  useEffect(() => {
    setEtapaDrawer(selectedEtapa);
  }, [selectedEtapa, codIbge]);

  useEffect(() => {
    if (!codIbge) return;
    const prevOverflow = document.body.style.overflow;
    // Trava o scroll da pagina atras do modal para evitar repaints pesados do backdrop-blur.
    document.body.style.overflow = "hidden";
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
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

  const activeSubfuncao = activeRecord
    ? subfuncoes[`${activeRecord.cod_ibge}_${activeRecord.ano}`]
    : undefined;

  const subfuncaoSegments = activeSubfuncao
    ? [
        {
          label: "Ensino Fundamental",
          pct: activeSubfuncao.fundamental_pct,
          valor: activeSubfuncao.fundamental,
          color: "#1D4E89",
        },
        {
          label: "Educação Infantil",
          pct: activeSubfuncao.infantil_pct,
          valor: activeSubfuncao.infantil,
          color: "#2E7D5B",
        },
        {
          label: "Administração Geral",
          pct: activeSubfuncao.administracao_pct,
          valor: activeSubfuncao.administracao,
          color: "#B84A39",
        },
        {
          label: "Outras subfunções",
          pct: activeSubfuncao.outras_pct,
          valor: activeSubfuncao.outras,
          color: "#94A3B8",
        },
      ]
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px] sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha do município ${nomeMunicipio}`}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F1F5F9] px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4E89]">
              Ficha do Município · {regiao}
            </p>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
              <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">
                {nomeMunicipio}
              </h2>
              <span className="text-xs tabular-nums text-[#64748B]">
                IBGE {codIbge}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-full border border-[#E2E8F0] bg-[#F1F5F9] p-0.5">
              {["Anos Iniciais", "Anos Finais"].map((etapa) => {
                const active = etapa === etapaDrawer;
                return (
                  <button
                    key={etapa}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setEtapaDrawer(etapa)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      active
                        ? "bg-white text-[#0F172A] shadow-xs"
                        : "text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    {etapa}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onCompareWithCity(codIbge)}
              className="cursor-pointer rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4E89] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[#1D4E89] hover:bg-[#F8FAFC] active:translate-y-px"
            >
              Comparar
            </button>

            <button
              type="button"
              onClick={onCopyLink}
              className="cursor-pointer rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A] active:translate-y-px"
            >
              {linkCopied ? "Link copiado" : "Copiar link"}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A] active:translate-y-px"
            >
              Fechar (Esc)
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {!activeRecord ? (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-4 text-sm text-[#475569]">
              Não há registros com nota municipal e despesa declarada para{" "}
              <strong>{nomeMunicipio}</strong> em <strong>{etapaDrawer}</strong>.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-3.5">
                  <p className="text-xs font-medium text-[#64748B]">
                    IDEB ({activeRecord.ano})
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-[#1D4E89]">
                    {formatIdeb(activeRecord.nota_ideb)}
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-[#64748B]">
                    {activeRecord.ranking_ideb}º de{" "}
                    {activeBenchmark?.total_municipios ?? "—"} em PE
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-3.5">
                  <p className="text-xs font-medium text-[#64748B]">
                    Gasto / hab. ({activeRecord.ano})
                  </p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-[#0F172A]">
                    {formatCurrency(activeRecord.gasto_per_capita)}
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-[#64748B]">
                    {activeRecord.ranking_gasto_per_capita}º maior gasto
                    {deflateIpca ? " · IPCA" : ""}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-3.5">
                  <p className="text-xs font-medium text-[#64748B]">
                    População ({activeRecord.ano})
                  </p>
                  <p className="mt-1 text-base font-bold tabular-nums text-[#0F172A]">
                    {formatInteger(activeRecord.populacao_referencia)} hab.
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-[#64748B]">
                    Total: {formatMillions(activeRecord.despesa_liquidada)}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-3.5">
                  <p className="text-xs font-medium text-[#64748B]">
                    {hasSpan
                      ? `Trajetória (${firstCycle.ano}–${lastCycle.ano})`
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
                      ? `${formatSignedDelta(deltaNotaTotal)} pts`
                      : activeRecord.quadrante}
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-[#64748B]">
                    {deltaGastoPct !== null
                      ? `Gasto: ${formatSignedPercent(deltaGastoPct)}${deflateIpca ? " real" : ""}`
                      : "1 ciclo disponível"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#0F172A]">
                      Nota IDEB (2019 a 2025)
                    </h3>
                    <div className="flex items-center gap-2.5 text-[11px] text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-block h-0.5 w-2.5 bg-[#1D4E89]" />
                        Cidade
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-block h-0.5 w-2.5 border-t border-dashed border-[#64748B]" />
                        Média PE
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 h-40 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={chartData}
                        margin={{ top: 8, right: 12, bottom: 2, left: -14 }}
                      >
                        <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" />
                        <XAxis
                          dataKey="ano"
                          tick={{ fontSize: 11, fill: "#475569" }}
                          stroke="#CBD5E1"
                        />
                        <YAxis
                          domain={["auto", "auto"]}
                          tickFormatter={(v: number) =>
                            v.toFixed(1).replace(".", ",")
                          }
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
                            borderRadius: 10,
                            borderColor: "#E2E8F0",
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
                          strokeWidth={2.4}
                          dot={{
                            r: 3.8,
                            fill: "#1D4E89",
                            stroke: "#FFFFFF",
                            strokeWidth: 1.5,
                          }}
                          connectNulls
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#0F172A]">
                      Gasto per Capita (2019 a 2025)
                      {deflateIpca && (
                        <span className="ml-1.5 text-[10px] font-medium text-[#1D4E89]">
                          R$ de 2025
                        </span>
                      )}
                    </h3>
                    <div className="flex items-center gap-2.5 text-[11px] text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-block h-0.5 w-2.5 bg-[#B84A39]" />
                        Cidade
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-block h-0.5 w-2.5 border-t border-dashed border-[#64748B]" />
                        Mediana PE
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 h-40 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={chartData}
                        margin={{ top: 8, right: 12, bottom: 2, left: 4 }}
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
                            name === "gastoMunicipio"
                              ? nomeMunicipio
                              : "Mediana PE",
                          ]}
                          contentStyle={{
                            borderRadius: 10,
                            borderColor: "#E2E8F0",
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
                          strokeWidth={2.4}
                          dot={{
                            r: 3.8,
                            fill: "#B84A39",
                            stroke: "#FFFFFF",
                            strokeWidth: 1.5,
                          }}
                          connectNulls
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {activeSubfuncao && (
                <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#0F172A]">
                      Composição do gasto em Educação ({activeRecord.ano})
                    </h3>
                    <span className="text-[11px] text-[#64748B]">
                      Subfunções liquidadas da Função 12 (SICONFI)
                    </span>
                  </div>

                  <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                    {subfuncaoSegments.map((seg) => (
                      <div
                        key={seg.label}
                        title={`${seg.label}: ${seg.pct.toFixed(1).replace(".", ",")}% (${formatMillions(seg.valor)})`}
                        style={{
                          width: `${seg.pct}%`,
                          backgroundColor: seg.color,
                        }}
                      />
                    ))}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {subfuncaoSegments.map((seg) => (
                      <div
                        key={seg.label}
                        className="rounded-lg bg-[#F7F8FA] px-2.5 py-2 tabular-nums"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="inline-block h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: seg.color }}
                          />
                          <span className="truncate text-[11px] text-[#475569]">
                            {seg.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-bold text-[#0F172A]">
                          {seg.pct.toFixed(1).replace(".", ",")}%
                        </p>
                        <p className="text-[10px] text-[#64748B]">
                          {formatMillions(seg.valor)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold text-[#0F172A]">
                  Histórico por ciclo
                </h3>
                <div className="mt-2 overflow-hidden rounded-xl border border-[#E5E7EB]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[11px] font-medium text-[#64748B]">
                        <th className="px-3.5 py-2">Ano</th>
                        <th className="px-3.5 py-2 text-right">
                          Gasto / hab.{deflateIpca ? " (IPCA)" : ""}
                        </th>
                        <th className="px-3.5 py-2 text-right">IDEB</th>
                        <th className="px-3.5 py-2">Quadrante</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {history.map((item) => {
                        const isSelectedYear = item.ano === selectedAno;
                        return (
                          <tr
                            key={item.ano}
                            className={
                              isSelectedYear ? "bg-[#EFF6FF]/60" : "bg-white"
                            }
                          >
                            <td className="px-3.5 py-2 font-semibold tabular-nums text-[#0F172A]">
                              {item.ano}
                            </td>
                            <td className="px-3.5 py-2 text-right tabular-nums text-[#0F172A]">
                              {formatCurrency(item.gasto_per_capita)}
                            </td>
                            <td className="px-3.5 py-2 text-right font-semibold tabular-nums text-[#1D4E89]">
                              {formatIdeb(item.nota_ideb)}
                            </td>
                            <td className="px-3.5 py-2">
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${QUADRANT_BADGE_CLASSES[item.quadrante]}`}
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
      </div>
    </div>
  );
}
