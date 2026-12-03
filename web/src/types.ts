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

export interface DashboardData {
  metadata: {
    fonte: string;
    anos: number[];
    etapas: string[];
    regioes: string[];
    quadrantes: Quadrante[];
  };
  benchmarks: BenchmarkRecord[];
  municipios: MunicipioRecord[];
  regioes: RegiaoRecord[];
  evolucao: EvolucaoRecord[];
}

export const QUADRANT_COLORS: Record<Quadrante, string> = {
  "Alta Eficiência": "#2E7D5B",
  "Alto Investimento / Alto Retorno": "#1D4E89",
  "Alerta de Ineficiência": "#B84A39",
  "Baixo Investimento / Baixo Retorno": "#64748B",
};

export const QUADRANT_BADGE_CLASSES: Record<Quadrante, string> = {
  "Alta Eficiência": "border-[#2E7D5B]/30 bg-[#2E7D5B]/10 text-[#1F5A41]",
  "Alto Investimento / Alto Retorno": "border-[#1D4E89]/30 bg-[#1D4E89]/10 text-[#163C6B]",
  "Alerta de Ineficiência": "border-[#B84A39]/30 bg-[#B84A39]/10 text-[#8F3527]",
  "Baixo Investimento / Baixo Retorno": "border-[#64748B]/30 bg-[#64748B]/10 text-[#334155]",
};

export const QUADRANT_ORDER: Quadrante[] = [
  "Alta Eficiência",
  "Alto Investimento / Alto Retorno",
  "Alerta de Ineficiência",
  "Baixo Investimento / Baixo Retorno",
];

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
