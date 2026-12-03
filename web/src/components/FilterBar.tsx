import { POPULATION_BANDS, PopulationBand } from "../types";

interface FilterBarProps {
  anos: number[];
  etapas: string[];
  regioes: string[];
  selectedAno: number;
  selectedEtapa: string;
  selectedRegiao: string;
  selectedPorte: PopulationBand;
  searchQuery: string;
  onAnoChange: (ano: number) => void;
  onEtapaChange: (etapa: string) => void;
  onRegiaoChange: (regiao: string) => void;
  onPorteChange: (porte: PopulationBand) => void;
  onSearchChange: (query: string) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
}

export function FilterBar({
  anos,
  etapas,
  regioes,
  selectedAno,
  selectedEtapa,
  selectedRegiao,
  selectedPorte,
  searchQuery,
  onAnoChange,
  onEtapaChange,
  onRegiaoChange,
  onPorteChange,
  onSearchChange,
  onResetFilters,
  hasActiveFilters,
}: FilterBarProps) {
  return (
    <div className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-end gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div>
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
            Ano do ciclo
          </span>
          <div className="inline-flex rounded border border-[#CBD5E1] bg-[#F1F5F9] p-0.5">
            {anos.map((ano) => {
              const active = ano === selectedAno;
              return (
                <button
                  key={ano}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onAnoChange(ano)}
                  className={`cursor-pointer rounded px-3 py-1.5 text-sm font-semibold tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4E89]/40 ${
                    active
                      ? "bg-[#1D4E89] text-white shadow-xs"
                      : "text-[#334155] hover:bg-white hover:text-[#0F172A]"
                  }`}
                >
                  {ano}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
            Etapa de ensino
          </span>
          <div className="inline-flex rounded border border-[#CBD5E1] bg-[#F1F5F9] p-0.5">
            {etapas.map((etapa) => {
              const active = etapa === selectedEtapa;
              return (
                <button
                  key={etapa}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onEtapaChange(etapa)}
                  className={`cursor-pointer rounded px-3 py-1.5 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4E89]/40 ${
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

        <div className="min-w-[185px] flex-1 sm:flex-none">
          <label
            htmlFor="filtro-regiao"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#475569]"
          >
            Mesorregião
          </label>
          <select
            id="filtro-regiao"
            value={selectedRegiao}
            onChange={(e) => onRegiaoChange(e.target.value)}
            className="w-full cursor-pointer rounded border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#0F172A] shadow-[0_1px_1px_rgba(15,23,42,0.04)] transition-colors hover:border-[#94A3B8] focus:border-[#1D4E89] focus:outline-none focus:ring-2 focus:ring-[#1D4E89]/20"
          >
            <option value="Todas">Todas as mesorregiões</option>
            {regioes.map((regiao) => (
              <option key={regiao} value={regiao}>
                {regiao}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[175px] flex-1 sm:flex-none">
          <label
            htmlFor="filtro-porte"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#475569]"
          >
            Porte populacional
          </label>
          <select
            id="filtro-porte"
            value={selectedPorte}
            onChange={(e) => onPorteChange(e.target.value as PopulationBand)}
            className="w-full cursor-pointer rounded border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#0F172A] shadow-[0_1px_1px_rgba(15,23,42,0.04)] transition-colors hover:border-[#94A3B8] focus:border-[#1D4E89] focus:outline-none focus:ring-2 focus:ring-[#1D4E89]/20"
          >
            {POPULATION_BANDS.map((band) => (
              <option key={band.id} value={band.id}>
                {band.label}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[190px] flex-1">
          <label
            htmlFor="busca-municipio"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#475569]"
          >
            Buscar município
          </label>
          <div className="relative">
            <input
              id="busca-municipio"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Ex.: Bonito, Ipojuca, Petrolina..."
              className="w-full rounded border border-[#CBD5E1] bg-white px-3 py-1.5 pr-8 text-sm text-[#0F172A] shadow-[0_1px_1px_rgba(15,23,42,0.04)] placeholder:text-[#94A3B8] transition-colors hover:border-[#94A3B8] focus:border-[#1D4E89] focus:outline-none focus:ring-2 focus:ring-[#1D4E89]/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Limpar busca"
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded px-1.5 py-0.5 text-xs font-bold text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              >
                ×
              </button>
            )}
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="cursor-pointer rounded border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.05)] transition-all hover:border-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4E89]/40"
          >
            Limpar filtros
          </button>
        )}
      </div>
    </div>
  );
}
