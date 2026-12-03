interface FilterBarProps {
  anos: number[];
  etapas: string[];
  regioes: string[];
  selectedAno: number;
  selectedEtapa: string;
  selectedRegiao: string;
  searchQuery: string;
  onAnoChange: (ano: number) => void;
  onEtapaChange: (etapa: string) => void;
  onRegiaoChange: (regiao: string) => void;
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
  searchQuery,
  onAnoChange,
  onEtapaChange,
  onRegiaoChange,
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
          <div className="inline-flex rounded border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
            {anos.map((ano) => {
              const active = ano === selectedAno;
              return (
                <button
                  key={ano}
                  type="button"
                  onClick={() => onAnoChange(ano)}
                  className={`cursor-pointer rounded px-3 py-1.5 text-sm font-medium tabular-nums transition-colors ${
                    active
                      ? "bg-[#1D4E89] text-white"
                      : "text-[#475569] hover:text-[#0F172A]"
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
          <div className="inline-flex rounded border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
            {etapas.map((etapa) => {
              const active = etapa === selectedEtapa;
              return (
                <button
                  key={etapa}
                  type="button"
                  onClick={() => onEtapaChange(etapa)}
                  className={`cursor-pointer rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#1D4E89] text-white"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  {etapa}
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-w-[210px] flex-1 sm:flex-none">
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
            className="w-full rounded border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-sm text-[#0F172A] focus:border-[#1D4E89] focus:outline-none"
          >
            <option value="Todas">Todas as mesorregiões</option>
            {regioes.map((regiao) => (
              <option key={regiao} value={regiao}>
                {regiao}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[220px] flex-1">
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
              className="w-full rounded border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 pr-8 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4E89] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Limpar busca"
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer px-1 text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
              >
                x
              </button>
            )}
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="cursor-pointer rounded border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]"
          >
            Limpar filtros
          </button>
        )}
      </div>
    </div>
  );
}
