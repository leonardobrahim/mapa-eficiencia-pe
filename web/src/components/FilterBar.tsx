import { useEffect, useRef, useState } from "react";
import { POPULATION_BANDS, PopulationBand } from "../types";

interface FilterBarProps {
  anos: number[];
  regioes: string[];
  selectedAno: number;
  selectedRegiao: string;
  selectedPorte: PopulationBand;
  searchQuery: string;
  onAnoChange: (ano: number) => void;
  onRegiaoChange: (regiao: string) => void;
  onPorteChange: (porte: PopulationBand) => void;
  onSearchChange: (query: string) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
}

interface DropdownOption {
  value: string;
  label: string;
}

interface FilterDropdownProps {
  label: string;
  value: string;
  options: DropdownOption[];
  minWidthClass: string;
  onChange: (value: string) => void;
}

function FilterDropdown({
  label,
  value,
  options,
  minWidthClass,
  onChange,
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const activeOption = options.find((opt) => opt.value === value) ?? options[0];

  return (
    <div ref={containerRef} className={`relative ${minWidthClass}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-full border bg-white px-3.5 py-1.5 text-xs shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4E89]/25 ${
          open
            ? "border-[#1D4E89] ring-2 ring-[#1D4E89]/15"
            : "border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
        }`}
      >
        <span className="flex items-center gap-1.5 truncate">
          <span className="font-medium text-[#64748B]">{label}</span>
          <span className="truncate font-semibold text-[#0F172A]">
            {activeOption?.label}
          </span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          className={`h-3.5 w-3.5 shrink-0 text-[#64748B] transition-transform duration-150 ${
            open ? "rotate-180 text-[#1D4E89]" : ""
          }`}
        >
          <path
            d="M4 6L8 10L12 6"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 z-40 mt-1.5 w-full min-w-full overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg"
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                    selected
                      ? "bg-[#EFF6FF] font-semibold text-[#1D4E89]"
                      : "text-[#334155] hover:bg-[#F7F8FA] hover:text-[#0F172A]"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {selected && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      fill="none"
                      className="h-3.5 w-3.5 shrink-0 text-[#1D4E89]"
                    >
                      <path
                        d="M3.5 8.5L6.5 11.5L12.5 5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function FilterBar({
  anos,
  regioes,
  selectedAno,
  selectedRegiao,
  selectedPorte,
  searchQuery,
  onAnoChange,
  onRegiaoChange,
  onPorteChange,
  onSearchChange,
  onResetFilters,
  hasActiveFilters,
}: FilterBarProps) {
  const regiaoOptions: DropdownOption[] = [
    { value: "Todas", label: "Todas" },
    ...regioes.map((r) => ({ value: r, label: r })),
  ];

  const porteOptions: DropdownOption[] = POPULATION_BANDS.map((band) => ({
    value: band.id,
    label: band.id === "Todos" ? "Todos" : band.label,
  }));

  return (
    <div className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2.5 px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 pl-3">
          <span className="mr-1 text-xs font-medium text-[#64748B]">Ano</span>
          {anos.map((ano) => {
            const active = ano === selectedAno;
            return (
              <button
                key={ano}
                type="button"
                aria-pressed={active}
                onClick={() => onAnoChange(ano)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4E89]/30 ${
                  active
                    ? "bg-[#1D4E89] text-white shadow-xs"
                    : "text-[#475569] hover:bg-white hover:text-[#0F172A]"
                }`}
              >
                {ano}
              </button>
            );
          })}
        </div>

        <FilterDropdown
          label="Região"
          value={selectedRegiao}
          options={regiaoOptions}
          minWidthClass="min-w-[235px] flex-1 sm:flex-none"
          onChange={onRegiaoChange}
        />

        <FilterDropdown
          label="Porte"
          value={selectedPorte}
          options={porteOptions}
          minWidthClass="min-w-[215px] flex-1 sm:flex-none"
          onChange={(val) => onPorteChange(val as PopulationBand)}
        />

        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]"
          >
            <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.8" />
            <path
              d="M13.5 13.5L17 17"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <input
            id="busca-municipio"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar município..."
            aria-label="Buscar município"
            className="w-full rounded-full border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pl-8 pr-8 text-xs text-[#0F172A] placeholder:text-[#94A3B8] transition-colors hover:border-[#CBD5E1] focus:border-[#1D4E89] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4E89]/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full px-1 text-xs font-bold text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0F172A]"
            >
              ×
            </button>
          )}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="ml-auto cursor-pointer rounded-full border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[#94A3B8] hover:bg-[#F8FAFC] hover:text-[#0F172A] active:translate-y-px"
          >
            Limpar filtros
          </button>
        )}
      </div>
    </div>
  );
}
