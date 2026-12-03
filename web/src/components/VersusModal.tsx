import { useEffect, useMemo, useRef, useState } from "react";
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
  normalizeText,
} from "../types";

export interface CityCatalogItem {
  cod_ibge: string;
  nome_municipio: string;
  regiao: string;
}

interface VersusModalProps {
  isOpen: boolean;
  selectedCodes: string[];
  catalog: CityCatalogItem[];
  allMunicipios: MunicipioRecord[];
  benchmarks: BenchmarkRecord[];
  subfuncoes: Record<string, SubfuncaoRecord>;
  selectedAno: number;
  selectedEtapa: string;
  deflateIpca: boolean;
  linkCopied: boolean;
  onChangeCodes: (codes: string[]) => void;
  onCopyLink: () => void;
  onClose: () => void;
}

const SERIES_COLORS = ["#1D4E89", "#2E7D5B", "#B84A39"] as const;

const PRESETS: Array<{ label: string; codes: string[] }> = [
  {
    label: "RMR: Recife, Olinda e Jaboatão",
    codes: ["2611606", "2609600", "2607901"],
  },
  {
    label: "Interior: Caruaru, Petrolina e Serra Talhada",
    codes: ["2604106", "2611101", "2613909"],
  },
  {
    label: "Contrastes: Barra de Guabiraba, Ipojuca e Xexéu",
    codes: ["2601300", "2607208", "2616506"],
  },
];

function formatMillions(value: number): string {
  const millions = value / 1_000_000;
  return `R$ ${millions.toFixed(1).replace(".", ",")} mi`;
}

interface CityPickerProps {
  slotLabel: string;
  color: string;
  selectedCode: string | null;
  disabledCodes: Set<string>;
  catalog: CityCatalogItem[];
  removable: boolean;
  onSelect: (codIbge: string) => void;
  onRemove?: () => void;
}

function CityPicker({
  slotLabel,
  color,
  selectedCode,
  disabledCodes,
  catalog,
  removable,
  onSelect,
  onRemove,
}: CityPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const currentCity = catalog.find((c) => c.cod_ibge === selectedCode);

  const filteredCatalog = useMemo(() => {
    const q = normalizeText(query);
    return catalog.filter((c) => {
      if (disabledCodes.has(c.cod_ibge) && c.cod_ibge !== selectedCode) {
        return false;
      }
      if (!q) return true;
      return normalizeText(c.nome_municipio).includes(q);
    });
  }, [catalog, disabledCodes, selectedCode, query]);

  return (
    <div ref={containerRef} className="relative flex-1">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border bg-white px-3 py-2 text-left text-xs shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all ${
            open
              ? "border-[#1D4E89] ring-2 ring-[#1D4E89]/15"
              : "border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
          }`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: color }}
            />
            <span className="min-w-0">
              <span className="block text-[10px] font-medium text-[#64748B]">
                {slotLabel}
              </span>
              <span className="block truncate font-semibold text-[#0F172A]">
                {currentCity ? currentCity.nome_municipio : "Adicionar município..."}
              </span>
            </span>
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            className={`h-3.5 w-3.5 shrink-0 text-[#64748B] transition-transform ${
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

        {removable && selectedCode && onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remover ${slotLabel}`}
            className="cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-bold text-[#64748B] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
          >
            ×
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-lg">
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Digite o nome da cidade..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-2.5 py-1.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4E89] focus:bg-white focus:outline-none"
          />
          <ul className="mt-1.5 max-h-48 overflow-y-auto">
            {filteredCatalog.length === 0 ? (
              <li className="px-2.5 py-2 text-xs text-[#64748B]">
                Nenhum município encontrado.
              </li>
            ) : (
              filteredCatalog.map((city) => {
                const isSelected = city.cod_ibge === selectedCode;
                return (
                  <li key={city.cod_ibge}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(city.cod_ibge);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                        isSelected
                          ? "bg-[#EFF6FF] font-semibold text-[#1D4E89]"
                          : "text-[#334155] hover:bg-[#F7F8FA]"
                      }`}
                    >
                      <span className="truncate">{city.nome_municipio}</span>
                      <span className="shrink-0 text-[10px] text-[#94A3B8]">
                        {city.regiao
                          .replace(" Pernambucano", "")
                          .replace(" Pernambucana", "")}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export function VersusModal({
  isOpen,
  selectedCodes,
  catalog,
  allMunicipios,
  benchmarks,
  subfuncoes,
  selectedAno,
  selectedEtapa,
  deflateIpca,
  linkCopied,
  onChangeCodes,
  onCopyLink,
  onClose,
}: VersusModalProps) {
  const [etapaModal, setEtapaModal] = useState<string>(selectedEtapa);

  useEffect(() => {
    setEtapaModal(selectedEtapa);
  }, [selectedEtapa, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const activeCodes = useMemo(
    () => selectedCodes.filter((c) => Boolean(c)).slice(0, 3),
    [selectedCodes]
  );

  const disabledSet = useMemo(() => new Set(activeCodes), [activeCodes]);

  const comparedCities = useMemo(() => {
    return activeCodes.map((cod, idx) => {
      const info = catalog.find((c) => c.cod_ibge === cod);
      const recsEtapa = allMunicipios
        .filter((m) => m.cod_ibge === cod && m.etapa_ensino === etapaModal)
        .sort((a, b) => a.ano - b.ano);

      const recAnoAI = allMunicipios.find(
        (m) =>
          m.cod_ibge === cod &&
          m.ano === selectedAno &&
          m.etapa_ensino === "Anos Iniciais"
      );
      const recAnoAF = allMunicipios.find(
        (m) =>
          m.cod_ibge === cod &&
          m.ano === selectedAno &&
          m.etapa_ensino === "Anos Finais"
      );
      const recAnoAtivo =
        etapaModal === "Anos Iniciais" ? recAnoAI : recAnoAF;
      const baseDespesa = recAnoAtivo ?? recAnoAI ?? recAnoAF;

      const rec2019 = recsEtapa.find((r) => r.ano === 2019);
      const rec2025 = recsEtapa.find((r) => r.ano === 2025);
      const deltaIdeb =
        rec2019 && rec2025
          ? Number((rec2025.nota_ideb - rec2019.nota_ideb).toFixed(2))
          : null;
      const deltaGastoPct =
        rec2019 && rec2025 && rec2019.gasto_per_capita > 0
          ? ((rec2025.gasto_per_capita - rec2019.gasto_per_capita) /
              rec2019.gasto_per_capita) *
            100
          : null;

      const sub = subfuncoes[`${cod}_${selectedAno}`];

      return {
        cod_ibge: cod,
        nome: info?.nome_municipio ?? cod,
        regiao: info?.regiao ?? "—",
        color: SERIES_COLORS[idx],
        recAnoAtivo,
        recAnoAI,
        recAnoAF,
        baseDespesa,
        recsEtapa,
        deltaIdeb,
        deltaGastoPct,
        fundamentalPct: sub ? sub.fundamental_pct : null,
      };
    });
  }, [activeCodes, catalog, allMunicipios, subfuncoes, selectedAno, etapaModal]);

  const idebChartData = useMemo(() => {
    const anos = [2019, 2021, 2023, 2025];
    return anos.map((ano) => {
      const bench = benchmarks.find(
        (b) => b.ano === ano && b.etapa_ensino === etapaModal
      );
      const row: Record<string, number | null> = {
        ano,
        mediaPE: bench ? bench.media_estadual_ideb : null,
      };
      comparedCities.forEach((city, idx) => {
        const rec = city.recsEtapa.find((r) => r.ano === ano);
        row[`c${idx}`] = rec ? rec.nota_ideb : null;
      });
      return row;
    });
  }, [comparedCities, benchmarks, etapaModal]);

  const gastoChartData = useMemo(() => {
    const anos = [2019, 2021, 2023, 2025];
    return anos.map((ano) => {
      const bench = benchmarks.find(
        (b) => b.ano === ano && b.etapa_ensino === etapaModal
      );
      const row: Record<string, number | null> = {
        ano,
        medianaPE: bench ? bench.mediana_estadual_gasto : null,
      };
      comparedCities.forEach((city, idx) => {
        const rec = allMunicipios.find(
          (m) => m.cod_ibge === city.cod_ibge && m.ano === ano
        );
        row[`c${idx}`] = rec ? rec.gasto_per_capita : null;
      });
      return row;
    });
  }, [comparedCities, allMunicipios, benchmarks, etapaModal]);

  if (!isOpen) return null;

  function handleSlotSelect(slotIndex: number, codIbge: string) {
    const next = [...activeCodes];
    next[slotIndex] = codIbge;
    onChangeCodes(next.filter(Boolean));
  }

  function handleRemoveThird() {
    onChangeCodes(activeCodes.slice(0, 2));
  }

  const bestIdebAI = Math.max(
    ...comparedCities.map((c) => c.recAnoAI?.nota_ideb ?? -1)
  );
  const bestIdebAF = Math.max(
    ...comparedCities.map((c) => c.recAnoAF?.nota_ideb ?? -1)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px] sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Comparador de municípios"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4E89]">
              Comparador Direto · Modo Versus
            </p>
            <h2 className="mt-0.5 text-lg font-bold tracking-tight text-[#0F172A]">
              Compare até 3 municípios lado a lado ({selectedAno})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-full border border-[#E2E8F0] bg-[#F1F5F9] p-0.5">
              {["Anos Iniciais", "Anos Finais"].map((etapa) => {
                const active = etapa === etapaModal;
                return (
                  <button
                    key={etapa}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setEtapaModal(etapa)}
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
              onClick={onCopyLink}
              className="cursor-pointer rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4E89] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[#1D4E89] hover:bg-[#F8FAFC] active:translate-y-px"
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
          <div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <CityPicker
                slotLabel="Município 1"
                color={SERIES_COLORS[0]}
                selectedCode={activeCodes[0] ?? null}
                disabledCodes={disabledSet}
                catalog={catalog}
                removable={false}
                onSelect={(cod) => handleSlotSelect(0, cod)}
              />
              <CityPicker
                slotLabel="Município 2"
                color={SERIES_COLORS[1]}
                selectedCode={activeCodes[1] ?? null}
                disabledCodes={disabledSet}
                catalog={catalog}
                removable={false}
                onSelect={(cod) => handleSlotSelect(1, cod)}
              />
              <CityPicker
                slotLabel="Município 3 (opcional)"
                color={SERIES_COLORS[2]}
                selectedCode={activeCodes[2] ?? null}
                disabledCodes={disabledSet}
                catalog={catalog}
                removable={true}
                onSelect={(cod) => handleSlotSelect(2, cod)}
                onRemove={handleRemoveThird}
              />
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-[#64748B]">
                Sugestões:
              </span>
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChangeCodes(preset.codes)}
                  className="cursor-pointer rounded-full border border-[#E2E8F0] bg-[#F7F8FA] px-2.5 py-1 text-[11px] font-medium text-[#475569] transition-colors hover:border-[#1D4E89] hover:bg-white hover:text-[#1D4E89]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
            <table className="w-full min-w-[560px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA]">
                  <th className="w-48 px-4 py-2.5 font-medium text-[#64748B]">
                    Indicador
                  </th>
                  {comparedCities.map((city) => (
                    <th key={city.cod_ibge} className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F172A]">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: city.color }}
                        />
                        {city.nome}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] tabular-nums">
                <tr>
                  <td className="px-4 py-2.5 text-[#64748B]">Mesorregião</td>
                  {comparedCities.map((city) => (
                    <td key={city.cod_ibge} className="px-4 py-2.5 text-[#334155]">
                      {city.regiao}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#64748B]">
                    População ({selectedAno})
                  </td>
                  {comparedCities.map((city) => (
                    <td
                      key={city.cod_ibge}
                      className="px-4 py-2.5 font-medium text-[#0F172A]"
                    >
                      {city.baseDespesa
                        ? `${formatInteger(city.baseDespesa.populacao_referencia)} hab.`
                        : "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#64748B]">
                    Gasto / hab. ({selectedAno}
                    {deflateIpca ? " · IPCA" : ""})
                  </td>
                  {comparedCities.map((city) => (
                    <td
                      key={city.cod_ibge}
                      className="px-4 py-2.5 font-bold text-[#0F172A]"
                    >
                      {city.baseDespesa
                        ? formatCurrency(city.baseDespesa.gasto_per_capita)
                        : "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#64748B]">
                    Despesa liquidada total ({selectedAno})
                  </td>
                  {comparedCities.map((city) => (
                    <td key={city.cod_ibge} className="px-4 py-2.5 text-[#334155]">
                      {city.baseDespesa
                        ? formatMillions(city.baseDespesa.despesa_liquidada)
                        : "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#64748B]">
                    IDEB Anos Iniciais ({selectedAno})
                  </td>
                  {comparedCities.map((city) => {
                    const nota = city.recAnoAI?.nota_ideb;
                    const isBest =
                      nota !== undefined &&
                      nota === bestIdebAI &&
                      comparedCities.length > 1;
                    return (
                      <td
                        key={city.cod_ibge}
                        className={`px-4 py-2.5 font-bold ${
                          isBest ? "text-[#2E7D5B]" : "text-[#1D4E89]"
                        }`}
                      >
                        {nota !== undefined ? formatIdeb(nota) : "—"}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#64748B]">
                    IDEB Anos Finais ({selectedAno})
                  </td>
                  {comparedCities.map((city) => {
                    const nota = city.recAnoAF?.nota_ideb;
                    const isBest =
                      nota !== undefined &&
                      nota === bestIdebAF &&
                      comparedCities.length > 1;
                    return (
                      <td
                        key={city.cod_ibge}
                        className={`px-4 py-2.5 font-bold ${
                          isBest ? "text-[#2E7D5B]" : "text-[#1D4E89]"
                        }`}
                      >
                        {nota !== undefined ? formatIdeb(nota) : "—"}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#64748B]">
                    Evolução 2019–2025 ({etapaModal})
                  </td>
                  {comparedCities.map((city) => (
                    <td key={city.cod_ibge} className="px-4 py-2.5">
                      {city.deltaIdeb !== null ? (
                        <span
                          className={`font-semibold ${
                            city.deltaIdeb > 0
                              ? "text-[#2E7D5B]"
                              : city.deltaIdeb < 0
                                ? "text-[#B84A39]"
                                : "text-[#475569]"
                          }`}
                        >
                          {formatSignedDelta(city.deltaIdeb)} pts
                        </span>
                      ) : (
                        "—"
                      )}
                      {city.deltaGastoPct !== null && (
                        <span className="ml-1.5 text-[11px] text-[#64748B]">
                          (gasto {formatSignedPercent(city.deltaGastoPct)})
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#64748B]">
                    % Ensino Fundamental ({selectedAno})
                  </td>
                  {comparedCities.map((city) => (
                    <td key={city.cod_ibge} className="px-4 py-2.5 text-[#334155]">
                      {city.fundamentalPct !== null
                        ? `${city.fundamentalPct.toFixed(1).replace(".", ",")}%`
                        : "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-[#64748B]">
                    Quadrante ({selectedAno} · {etapaModal})
                  </td>
                  {comparedCities.map((city) => (
                    <td key={city.cod_ibge} className="px-4 py-2.5">
                      {city.recAnoAtivo ? (
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${QUADRANT_BADGE_CLASSES[city.recAnoAtivo.quadrante]}`}
                        >
                          {city.recAnoAtivo.quadrante}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#0F172A]">
                  Evolução IDEB — {etapaModal} (2019 a 2025)
                </h3>
                <span className="text-[11px] text-[#64748B]">
                  Tracejado: Média PE
                </span>
              </div>
              <div className="mt-3 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={idebChartData}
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
                      tickFormatter={(v: number) => v.toFixed(1).replace(".", ",")}
                      tick={{ fontSize: 11, fill: "#475569" }}
                      stroke="#CBD5E1"
                    />
                    <Tooltip
                      formatter={(value: unknown, name: string) => {
                        const formatted =
                          value !== null && value !== undefined
                            ? formatIdeb(Number(value))
                            : "Sem dado";
                        if (name === "mediaPE") return [formatted, "Média PE"];
                        const idx = Number(name.slice(1));
                        return [formatted, comparedCities[idx]?.nome ?? name];
                      }}
                      contentStyle={{
                        borderRadius: 10,
                        borderColor: "#E2E8F0",
                        fontSize: 12,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="mediaPE"
                      stroke="#94A3B8"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      dot={false}
                      connectNulls
                      isAnimationActive={false}
                    />
                    {comparedCities.map((city, idx) => (
                      <Line
                        key={city.cod_ibge}
                        type="monotone"
                        dataKey={`c${idx}`}
                        stroke={city.color}
                        strokeWidth={2.4}
                        dot={{
                          r: 3.5,
                          fill: city.color,
                          stroke: "#FFFFFF",
                          strokeWidth: 1.5,
                        }}
                        connectNulls
                        isAnimationActive={false}
                      />
                    ))}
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
                      IPCA 2025
                    </span>
                  )}
                </h3>
                <span className="text-[11px] text-[#64748B]">
                  Tracejado: Mediana PE
                </span>
              </div>
              <div className="mt-3 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={gastoChartData}
                    margin={{ top: 8, right: 12, bottom: 2, left: 6 }}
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
                      formatter={(value: unknown, name: string) => {
                        const formatted =
                          value !== null && value !== undefined
                            ? formatCurrency(Number(value))
                            : "Sem dado";
                        if (name === "medianaPE") return [formatted, "Mediana PE"];
                        const idx = Number(name.slice(1));
                        return [formatted, comparedCities[idx]?.nome ?? name];
                      }}
                      contentStyle={{
                        borderRadius: 10,
                        borderColor: "#E2E8F0",
                        fontSize: 12,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="medianaPE"
                      stroke="#94A3B8"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      dot={false}
                      connectNulls
                      isAnimationActive={false}
                    />
                    {comparedCities.map((city, idx) => (
                      <Line
                        key={city.cod_ibge}
                        type="monotone"
                        dataKey={`c${idx}`}
                        stroke={city.color}
                        strokeWidth={2.4}
                        dot={{
                          r: 3.5,
                          fill: city.color,
                          stroke: "#FFFFFF",
                          strokeWidth: 1.5,
                        }}
                        connectNulls
                        isAnimationActive={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
