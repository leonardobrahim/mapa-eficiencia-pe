import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  EvolucaoRecord,
  PopulationBand,
  RegiaoRecord,
  formatCurrency,
  formatIdeb,
  formatInteger,
  formatSignedDelta,
  formatSignedPercent,
  getPopulationBandLabel,
  matchesPopulationBand,
} from "../types";

interface RegionalComparisonProps {
  regioesData: RegiaoRecord[];
  evolucaoData: EvolucaoRecord[];
  selectedAno: number;
  selectedEtapa: string;
  selectedRegiao: string;
  selectedPorte: PopulationBand;
  onSelectRegiao: (regiao: string) => void;
  onSelectMunicipioName: (nome: string) => void;
}

function shortRegionName(name: string): string {
  return name.replace(" Pernambucano", "").replace(" Pernambucana", "");
}

interface RegionTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: RegiaoRecord }>;
}

function RegionTooltip({ active, payload }: RegionTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const r = payload[0].payload;
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-xs shadow-md">
      <p className="font-semibold text-[#0F172A]">{r.regiao}</p>
      <div className="mt-1.5 space-y-1 tabular-nums">
        <p className="text-[#475569]">
          Municípios: <strong className="text-[#0F172A]">{r.total_municipios}</strong>
        </p>
        <p className="text-[#475569]">
          IDEB médio: <strong className="text-[#1D4E89]">{formatIdeb(r.nota_ideb_media)}</strong>
        </p>
        <p className="text-[#475569]">
          Gasto médio/hab.:{" "}
          <strong className="text-[#0F172A]">{formatCurrency(r.gasto_per_capita_medio)}</strong>
        </p>
        <p className="text-[#475569]">
          Alta Eficiência: <strong className="text-[#2E7D5B]">{r.qtd_alta_eficiencia}</strong> | Alerta:{" "}
          <strong className="text-[#B84A39]">{r.qtd_alerta_ineficiencia}</strong>
        </p>
      </div>
    </div>
  );
}

export function RegionalComparison({
  regioesData,
  evolucaoData,
  selectedAno,
  selectedEtapa,
  selectedRegiao,
  selectedPorte,
  onSelectRegiao,
  onSelectMunicipioName,
}: RegionalComparisonProps) {
  const [evolutionTab, setEvolutionTab] = useState<"avancos" | "recuos">("avancos");

  const orderedRegions = [...regioesData].sort(
    (a, b) => b.nota_ideb_media - a.nota_ideb_media
  );

  const filteredEvolucao = evolucaoData.filter((e) => {
    if (selectedRegiao !== "Todas" && e.regiao !== selectedRegiao) return false;
    if (!matchesPopulationBand(e.populacao, selectedPorte)) return false;
    return true;
  });

  const evolutionFilterLabel = [
    selectedRegiao !== "Todas" ? selectedRegiao : null,
    selectedPorte !== "Todos" ? getPopulationBandLabel(selectedPorte) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const maioresAvancos = [...filteredEvolucao]
    .filter((e) => e.variacao_nota > 0)
    .sort((a, b) => b.variacao_nota - a.variacao_nota)
    .slice(0, 5);

  const maioresRecuos = [...filteredEvolucao]
    .filter((e) => e.variacao_nota < 0 && e.variacao_gasto_pct > 0)
    .sort((a, b) => a.variacao_nota - b.variacao_nota)
    .slice(0, 5);

  const anoInicial = evolucaoData[0]?.ano_inicial ?? 2019;
  const anoFinal = evolucaoData[0]?.ano_final ?? 2025;

  const maxGastoBar = orderedRegions.reduce(
    (max, r) => (r.gasto_per_capita_medio > max ? r.gasto_per_capita_medio : max),
    1500
  );

  const activeList = evolutionTab === "avancos" ? maioresAvancos : maioresRecuos;

  return (
    <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
      <div className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-7">
        <div className="border-b border-[#F1F5F9] pb-3">
          <h2 className="text-base font-semibold text-[#0F172A]">
            Comparativo entre as 5 Mesorregiões ({selectedAno})
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {selectedEtapa}. Clique em uma barra para filtrar a mesorregião.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#475569]">
              IDEB médio
            </p>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={orderedRegions}
                  layout="vertical"
                  margin={{ top: 4, right: 42, bottom: 4, left: 4 }}
                >
                  <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 7]}
                    tick={{ fontSize: 11, fill: "#475569" }}
                    stroke="#CBD5E1"
                  />
                  <YAxis
                    type="category"
                    dataKey="regiao"
                    width={106}
                    tickFormatter={shortRegionName}
                    tick={{ fontSize: 11, fill: "#0F172A" }}
                    stroke="#CBD5E1"
                  />
                  <Tooltip content={<RegionTooltip />} />
                  <Bar
                    dataKey="nota_ideb_media"
                    radius={[0, 2, 2, 0]}
                    barSize={22}
                    isAnimationActive={false}
                    onClick={(entry) => {
                      if (entry && entry.regiao) {
                        const r = String(entry.regiao);
                        onSelectRegiao(selectedRegiao === r ? "Todas" : r);
                      }
                    }}
                  >
                    {orderedRegions.map((entry) => {
                      const isSelected =
                        selectedRegiao === "Todas" || selectedRegiao === entry.regiao;
                      return (
                        <Cell
                          key={entry.regiao}
                          fill={isSelected ? "#1D4E89" : "#CBD5E1"}
                          style={{ cursor: "pointer" }}
                        />
                      );
                    })}
                    <LabelList
                      dataKey="nota_ideb_media"
                      position="right"
                      formatter={(v: unknown) => formatIdeb(Number(v))}
                      style={{ fontSize: 11, fill: "#0F172A", fontWeight: 600 }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#475569]">
              Gasto médio por habitante (R$)
            </p>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={orderedRegions}
                  layout="vertical"
                  margin={{ top: 4, right: 56, bottom: 4, left: 4 }}
                >
                  <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, Math.ceil((maxGastoBar + 250) / 500) * 500]}
                    tickFormatter={(v: number) => `${formatInteger(v)}`}
                    tick={{ fontSize: 11, fill: "#475569" }}
                    stroke="#CBD5E1"
                  />
                  <YAxis
                    type="category"
                    dataKey="regiao"
                    width={106}
                    tickFormatter={shortRegionName}
                    tick={{ fontSize: 11, fill: "#0F172A" }}
                    stroke="#CBD5E1"
                  />
                  <Tooltip content={<RegionTooltip />} />
                  <Bar
                    dataKey="gasto_per_capita_medio"
                    radius={[0, 2, 2, 0]}
                    barSize={22}
                    isAnimationActive={false}
                    onClick={(entry) => {
                      if (entry && entry.regiao) {
                        const r = String(entry.regiao);
                        onSelectRegiao(selectedRegiao === r ? "Todas" : r);
                      }
                    }}
                  >
                    {orderedRegions.map((entry) => {
                      const isSelected =
                        selectedRegiao === "Todas" || selectedRegiao === entry.regiao;
                      return (
                        <Cell
                          key={entry.regiao}
                          fill={isSelected ? "#475569" : "#CBD5E1"}
                          style={{ cursor: "pointer" }}
                        />
                      );
                    })}
                    <LabelList
                      dataKey="gasto_per_capita_medio"
                      position="right"
                      formatter={(v: unknown) => `R$ ${formatInteger(Number(v))}`}
                      style={{ fontSize: 11, fill: "#0F172A", fontWeight: 600 }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-5">
        <div className="border-b border-[#F1F5F9] pb-3">
          <h2 className="text-base font-semibold text-[#0F172A]">
            Evolução {anoInicial} a {anoFinal} ({selectedEtapa})
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {evolutionFilterLabel
              ? `Recorte filtrado: ${evolutionFilterLabel}.`
              : "Destaques extremos no estado. Clique em um município para abrir a ficha histórica."}
          </p>
        </div>

        <div className="mt-3 inline-flex w-full rounded-full border border-[#E2E8F0] bg-[#F1F5F9] p-0.5">
          <button
            type="button"
            aria-pressed={evolutionTab === "avancos"}
            onClick={() => setEvolutionTab("avancos")}
            className={`flex-1 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E7D5B]/30 ${
              evolutionTab === "avancos"
                ? "bg-white text-[#1E6648] shadow-xs"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            Maiores avanços ({maioresAvancos.length})
          </button>
          <button
            type="button"
            aria-pressed={evolutionTab === "recuos"}
            onClick={() => setEvolutionTab("recuos")}
            className={`flex-1 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84A39]/30 ${
              evolutionTab === "recuos"
                ? "bg-white text-[#A83B2B] shadow-xs"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            Maiores recuos ({maioresRecuos.length})
          </button>
        </div>

        <p className="mt-2.5 text-[11px] text-[#64748B]">
          {evolutionTab === "avancos"
            ? `Municípios com maior ganho de nota no IDEB entre ${anoInicial} e ${anoFinal}.`
            : "Municípios com queda no IDEB apesar do aumento no gasto por habitante."}
        </p>

        <ul className="mt-2 flex-1 divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
          {activeList.length === 0 ? (
            <li className="py-4 text-xs text-[#64748B]">
              {evolutionTab === "avancos"
                ? "Nenhum avanço registrado neste recorte."
                : "Nenhum recuo com aumento de gasto neste recorte."}
            </li>
          ) : (
            activeList.map((item) => {
              const isAdvance = evolutionTab === "avancos";
              return (
                <li key={item.cod_ibge}>
                  <button
                    type="button"
                    onClick={() => onSelectMunicipioName(item.nome_municipio)}
                    className="group flex w-full cursor-pointer items-center justify-between gap-2 rounded px-2 py-2.5 text-left text-xs transition-colors hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4E89]/40"
                  >
                    <div>
                      <p className="font-semibold text-[#0F172A] group-hover:text-[#1D4E89]">
                        {item.nome_municipio}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {shortRegionName(item.regiao)} | Gasto{" "}
                        {formatSignedPercent(item.variacao_gasto_pct)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <div className="text-right tabular-nums">
                        <p
                          className={`font-bold ${
                            isAdvance ? "text-[#2E7D5B]" : "text-[#B84A39]"
                          }`}
                        >
                          {formatSignedDelta(item.variacao_nota)} pts
                        </p>
                        <p className="text-[11px] text-[#475569]">
                          {formatIdeb(item.nota_ideb_inicial)} para{" "}
                          {formatIdeb(item.nota_ideb_final)}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="text-sm font-semibold text-[#CBD5E1] transition-colors group-hover:text-[#1D4E89]"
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
    </section>
  );
}
