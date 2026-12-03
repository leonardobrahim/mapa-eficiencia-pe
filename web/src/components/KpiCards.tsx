import {
  BenchmarkRecord,
  MunicipioRecord,
  PopulationBand,
  computeMedian,
  formatCurrency,
  formatIdeb,
  formatInteger,
  getPopulationBandLabel,
} from "../types";

interface KpiCardsProps {
  records: MunicipioRecord[];
  benchmark: BenchmarkRecord | undefined;
  selectedAno: number;
  selectedRegiao: string;
  selectedPorte: PopulationBand;
}

export function KpiCards({
  records,
  benchmark,
  selectedAno,
  selectedRegiao,
  selectedPorte,
}: KpiCardsProps) {
  const total = records.length;
  const medianGasto = computeMedian(records.map((r) => r.gasto_per_capita));
  const avgIdeb =
    total > 0 ? records.reduce((acc, r) => acc + r.nota_ideb, 0) / total : 0;

  const altaEficiencia = records.filter(
    (r) => r.quadrante === "Alta Eficiência"
  ).length;
  const alertaIneficiencia = records.filter(
    (r) => r.quadrante === "Alerta de Ineficiência"
  ).length;

  const comMeta = records.filter((r) => r.meta_ideb !== null);
  const atingiramMeta = comMeta.filter((r) => r.atingiu_meta === 1).length;
  const pctMeta =
    comMeta.length > 0 ? (100 * atingiramMeta) / comMeta.length : null;

  const pctAlta = total > 0 ? ((100 * altaEficiencia) / total).toFixed(1).replace(".", ",") : "0,0";
  const pctAlerta = total > 0 ? ((100 * alertaIneficiencia) / total).toFixed(1).replace(".", ",") : "0,0";

  const contextParts: string[] = [];
  if (selectedRegiao !== "Todas") contextParts.push(selectedRegiao);
  if (selectedPorte !== "Todos") contextParts.push(getPopulationBandLabel(selectedPorte));
  const sliceSubtitle =
    contextParts.length > 0
      ? contextParts.join(" · ")
      : `Rede municipal com nota e DCA em ${selectedAno}`;

  return (
    <section
      aria-label="Indicadores do recorte"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
    >
      <div className="rounded border border-[#E2E8F0] bg-[#FFFFFF] p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
          Municípios no recorte
        </p>
        <p className="mt-2 text-2xl font-bold tabular-nums text-[#0F172A]">
          {formatInteger(total)}
        </p>
        <p className="mt-1 text-xs text-[#64748B]">{sliceSubtitle}</p>
      </div>

      <div className="rounded border border-[#E2E8F0] bg-[#FFFFFF] p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
          Gasto mediano / hab.
        </p>
        <p className="mt-2 text-2xl font-bold tabular-nums text-[#0F172A]">
          {total > 0 ? formatCurrency(medianGasto) : "—"}
        </p>
        <p className="mt-1 text-xs tabular-nums text-[#64748B]">
          {benchmark
            ? `Mediana estadual: ${formatCurrency(benchmark.mediana_estadual_gasto)}`
            : "Despesa liquidada Função 12"}
        </p>
      </div>

      <div className="rounded border border-[#E2E8F0] bg-[#FFFFFF] p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
          IDEB médio
        </p>
        <p className="mt-2 text-2xl font-bold tabular-nums text-[#1D4E89]">
          {total > 0 ? formatIdeb(avgIdeb) : "—"}
        </p>
        <p className="mt-1 text-xs tabular-nums text-[#64748B]">
          {pctMeta !== null
            ? `${pctMeta.toFixed(1).replace(".", ",")}% atingiram a meta INEP`
            : `Sem meta oficial INEP em ${selectedAno}`}
        </p>
      </div>

      <div className="rounded border border-[#E2E8F0] border-t-2 border-t-[#2E7D5B] bg-[#FFFFFF] p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
          Alta Eficiência
        </p>
        <p className="mt-2 text-2xl font-bold tabular-nums text-[#2E7D5B]">
          {formatInteger(altaEficiencia)}
        </p>
        <p className="mt-1 text-xs tabular-nums text-[#64748B]">
          {pctAlta}% do recorte (menor gasto, nota acima da média)
        </p>
      </div>

      <div className="rounded border border-[#E2E8F0] border-t-2 border-t-[#B84A39] bg-[#FFFFFF] p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
          Alerta de Ineficiência
        </p>
        <p className="mt-2 text-2xl font-bold tabular-nums text-[#B84A39]">
          {formatInteger(alertaIneficiencia)}
        </p>
        <p className="mt-1 text-xs tabular-nums text-[#64748B]">
          {pctAlerta}% do recorte (maior gasto, nota abaixo da média)
        </p>
      </div>
    </section>
  );
}
