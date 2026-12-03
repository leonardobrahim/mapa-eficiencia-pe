export type Quadrante =
  | "Alta Eficiência"
  | "Alto Investimento / Alto Retorno"
  | "Alerta de Ineficiência"
  | "Baixo Investimento / Baixo Retorno";

export interface MunicipioRecord {
  cod_ibge: string;
  nome_municipio: string;
  regiao: string;
  populacao: number;
  ano: number;
  etapa_ensino: string;
  despesa_empenhada: number;
  despesa_liquidada: number;
  populacao_referencia: number;
  gasto_per_capita: number;
  nota_ideb: number;
  meta_ideb: number | null;
  variacao_ideb: number | null;
  atingiu_meta: number | null;
  media_estadual_gasto: number;
  media_estadual_ideb: number;
  mediana_estadual_gasto: number;
  mediana_estadual_ideb: number;
  ranking_ideb: number;
  ranking_gasto_per_capita: number;
  percentil_gasto: number;
  percentil_ideb: number;
  indice_eficiencia_relativa: number;
  quadrante: Quadrante;
}

export interface RegiaoRecord {
  ano: number;
  etapa_ensino: string;
  regiao: string;
  total_municipios: number;
  populacao_total: number;
  investimento_total: number;
  gasto_per_capita_medio: number;
  gasto_per_capita_ponderado: number;
  nota_ideb_media: number;
  pct_atingiu_meta: number | null;
  qtd_alta_eficiencia: number;
  qtd_alto_investimento_retorno: number;
  qtd_alerta_ineficiencia: number;
  qtd_baixo_investimento_retorno: number;
}

export interface EvolucaoRecord {
  cod_ibge: string;
  nome_municipio: string;
  regiao: string;
  populacao: number;
  etapa_ensino: string;
  ano_inicial: number;
  ano_final: number;
  gasto_per_capita_inicial: number;
  gasto_per_capita_final: number;
  variacao_gasto_pct: number;
  nota_ideb_inicial: number;
  nota_ideb_final: number;
  variacao_nota: number;
  quadrante_inicial: Quadrante;
  quadrante_final: Quadrante;
}

export interface BenchmarkRecord {
  ano: number;
  etapa_ensino: string;
  total_municipios: number;
  investimento_total: number;
  media_estadual_gasto: number;
  media_estadual_ideb: number;
  mediana_estadual_gasto: number;
  mediana_estadual_ideb: number;
  pct_atingiu_meta: number | null;
}

export interface SubfuncaoRecord {
  fundamental: number;
  infantil: number;
  administracao: number;
  outras: number;
  fundamental_pct: number;
  infantil_pct: number;
  administracao_pct: number;
  outras_pct: number;
}

export interface DashboardData {
  metadata: {
    fonte: string;
    anos: number[];
    etapas: string[];
    regioes: string[];
    quadrantes: Quadrante[];
    ipca_fatores_2025: Record<string, number>;
    ipca_fonte: string;
  };
  benchmarks: BenchmarkRecord[];
  municipios: MunicipioRecord[];
  regioes: RegiaoRecord[];
  evolucao: EvolucaoRecord[];
  subfuncoes: Record<string, SubfuncaoRecord>;
}

export const QUADRANT_COLORS: Record<Quadrante, string> = {
  "Alta Eficiência": "#2E7D5B",
  "Alto Investimento / Alto Retorno": "#1D4E89",
  "Alerta de Ineficiência": "#B84A39",
  "Baixo Investimento / Baixo Retorno": "#64748B",
};

export const QUADRANT_BADGE_CLASSES: Record<Quadrante, string> = {
  "Alta Eficiência": "bg-[#EBF7F1] text-[#1E6648]",
  "Alto Investimento / Alto Retorno": "bg-[#EBF3FB] text-[#1D4E89]",
  "Alerta de Ineficiência": "bg-[#FCEEEE] text-[#A83B2B]",
  "Baixo Investimento / Baixo Retorno": "bg-[#F1F5F9] text-[#475569]",
};

export const QUADRANT_ORDER: Quadrante[] = [
  "Alta Eficiência",
  "Alto Investimento / Alto Retorno",
  "Alerta de Ineficiência",
  "Baixo Investimento / Baixo Retorno",
];

export type PopulationBand =
  | "Todos"
  | "ate_10k"
  | "10k_25k"
  | "25k_50k"
  | "50k_100k"
  | "acima_100k";

export const POPULATION_BANDS: Array<{ id: PopulationBand; label: string }> = [
  { id: "Todos", label: "Todos os portes" },
  { id: "ate_10k", label: "Até 10 mil hab." },
  { id: "10k_25k", label: "10 mil a 25 mil hab." },
  { id: "25k_50k", label: "25 mil a 50 mil hab." },
  { id: "50k_100k", label: "50 mil a 100 mil hab." },
  { id: "acima_100k", label: "Acima de 100 mil hab." },
];

export function matchesPopulationBand(
  populacao: number,
  band: PopulationBand
): boolean {
  switch (band) {
    case "ate_10k":
      return populacao < 10_000;
    case "10k_25k":
      return populacao >= 10_000 && populacao < 25_000;
    case "25k_50k":
      return populacao >= 25_000 && populacao < 50_000;
    case "50k_100k":
      return populacao >= 50_000 && populacao < 100_000;
    case "acima_100k":
      return populacao >= 100_000;
    default:
      return true;
  }
}

export function getPopulationBandLabel(band: PopulationBand): string {
  return POPULATION_BANDS.find((b) => b.id === band)?.label ?? "Todos os portes";
}

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const integerFormatter = new Intl.NumberFormat("pt-BR");

const decimalFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

export function formatInteger(value: number): string {
  return integerFormatter.format(Math.round(value));
}

export function formatIdeb(value: number): string {
  return decimalFormatter.format(value);
}

export function formatSignedDelta(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return "—";
  }
  const signal = value > 0 ? "+" : "";
  return `${signal}${decimalFormatter.format(value)}`;
}

export function formatSignedPercent(value: number): string {
  const signal = value > 0 ? "+" : "";
  return `${signal}${value.toFixed(1).replace(".", ",")}%`;
}

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

export function computePearson(xs: number[], ys: number[]): number | null {
  const n = xs.length;
  if (n < 3 || ys.length !== n) return null;

  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i += 1) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let cov = 0;
  let varX = 0;
  let varY = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    cov += dx * dy;
    varX += dx * dx;
    varY += dy * dy;
  }

  if (varX === 0 || varY === 0) return null;
  return cov / Math.sqrt(varX * varY);
}

// Atribui postos medios em caso de empate, equivalente ao metodo "average" do pandas/scipy.
function computeAverageRanks(values: number[]): number[] {
  const indexed = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(values.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) {
      j += 1;
    }
    const avgRank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k += 1) {
      ranks[indexed[k].i] = avgRank;
    }
    i = j + 1;
  }
  return ranks;
}

export function computeSpearman(xs: number[], ys: number[]): number | null {
  if (xs.length < 3 || ys.length !== xs.length) return null;
  return computePearson(computeAverageRanks(xs), computeAverageRanks(ys));
}

export function describeCorrelation(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return "Amostra insuficiente";
  }
  const abs = Math.abs(value);
  if (abs < 0.1) return "Sem relação clara";
  const direction = value > 0 ? "Positiva" : "Inversa";
  if (abs < 0.3) return `${direction} fraca`;
  if (abs < 0.6) return `${direction} moderada`;
  return `${direction} forte`;
}

export function explainCorrelationPlain(
  spearman: number | null,
  pearson: number | null,
  count: number
): string {
  const ref = spearman ?? pearson;
  if (ref === null || Number.isNaN(ref) || count < 3) {
    return "Amostra insuficiente neste recorte para avaliar a relação entre gasto e nota.";
  }

  const labelCount = `${count} ${count === 1 ? "município" : "municípios"}`;
  const abs = Math.abs(ref);

  if (abs < 0.1) {
    return `Neste recorte (${labelCount}), praticamente não há relação entre gastar mais por habitante e obter notas maiores no IDEB.`;
  }
  if (ref > 0 && abs < 0.3) {
    return `Neste recorte (${labelCount}), a relação é fraca: gastar mais por habitante não garante nota maior no IDEB.`;
  }
  if (ref > 0 && abs < 0.6) {
    return `Neste recorte (${labelCount}), há tendência moderada: municípios com maior gasto por habitante tendem a alcançar notas mais altas.`;
  }
  if (ref > 0) {
    return `Neste recorte (${labelCount}), há forte associação: maior gasto por habitante acompanha notas mais altas no IDEB.`;
  }
  if (abs < 0.3) {
    return `Neste recorte (${labelCount}), a relação é fraca e inversa: gastos maiores não se traduziram em notas mais altas.`;
  }
  return `Neste recorte (${labelCount}), há relação inversa: municípios com maior gasto por habitante registraram notas menores no IDEB.`;
}

export function formatCorrelation(value: number | null): string {
  if (value === null || Number.isNaN(value)) return "—";
  return value.toFixed(2).replace(".", ",");
}
