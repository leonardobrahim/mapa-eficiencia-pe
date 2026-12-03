import { useMemo, useState } from "react";
import rawMapData from "../data/pe_map_paths.json";
import {
  MunicipioRecord,
  QUADRANT_BADGE_CLASSES,
  QUADRANT_COLORS,
  QUADRANT_ORDER,
  Quadrante,
  formatCurrency,
  formatIdeb,
  formatInteger,
  formatSignedDelta,
} from "../types";

type MapMetricMode = "quadrante" | "ideb" | "gasto";

interface MapGeometryItem {
  cod_ibge: string;
  cx: number;
  cy: number;
  d: string;
}

interface MapGeometryData {
  source: string;
  width: number;
  height: number;
  municipios: MapGeometryItem[];
}

const mapData = rawMapData as MapGeometryData;

const IDEB_RAMP = ["#DCE7F3", "#A3C1DF", "#6494C4", "#2F69A3", "#133A63"];
const GASTO_RAMP = ["#F3EAE6", "#E5C6B9", "#D39682", "#B84A39", "#7F2B1E"];

interface MunicipioCatalogEntry {
  nome_municipio: string;
  regiao: string;
}

interface PernambucoMapProps {
  yearEtapaRecords: MunicipioRecord[];
  activeRecords: MunicipioRecord[];
  municipiosCatalog: Map<string, MunicipioCatalogEntry>;
  highlightedIds: Set<string>;
  hasHighlight: boolean;
  selectedAno: number;
  selectedEtapa: string;
  selectedQuadrante: Quadrante | "Todos";
  onQuadranteChange: (q: Quadrante | "Todos") => void;
  onSelectMunicipio: (codIbge: string) => void;
}

interface HoverState {
  codIbge: string;
  x: number;
  y: number;
  containerWidth: number;
}

function getSequentialStep(value: number, min: number, max: number, steps: number): number {
  if (max <= min) return Math.floor(steps / 2);
  const ratio = (value - min) / (max - min);
  const idx = Math.floor(ratio * steps);
  return Math.max(0, Math.min(steps - 1, idx));
}

export function PernambucoMap({
  yearEtapaRecords,
  activeRecords,
  municipiosCatalog,
  highlightedIds,
  hasHighlight,
  selectedAno,
  selectedEtapa,
  selectedQuadrante,
  onQuadranteChange,
  onSelectMunicipio,
}: PernambucoMapProps) {
  const [colorMode, setColorMode] = useState<MapMetricMode>("quadrante");
  const [hoverState, setHoverState] = useState<HoverState | null>(null);

  const allByCode = useMemo(() => {
    const map = new Map<string, MunicipioRecord>();
    for (const r of yearEtapaRecords) {
      map.set(r.cod_ibge, r);
    }
    return map;
  }, [yearEtapaRecords]);

  const activeByCode = useMemo(() => {
    const map = new Map<string, MunicipioRecord>();
    for (const r of activeRecords) {
      map.set(r.cod_ibge, r);
    }
    return map;
  }, [activeRecords]);

  const geomByCode = useMemo(() => {
    const map = new Map<string, MapGeometryItem>();
    for (const g of mapData.municipios) {
      map.set(g.cod_ibge, g);
    }
    return map;
  }, []);

  // Limites para escalas sequenciais calculados sobre o ano/etapa inteiro para manter comparabilidade ao filtrar.
  const scaleBounds = useMemo(() => {
    if (yearEtapaRecords.length === 0) {
      return { minIdeb: 3, maxIdeb: 8, minGasto: 500, maxGasto: 3000 };
    }
    let minIdeb = Infinity;
    let maxIdeb = -Infinity;
    let minGasto = Infinity;
    let maxGasto = -Infinity;
    for (const r of yearEtapaRecords) {
      if (r.nota_ideb < minIdeb) minIdeb = r.nota_ideb;
      if (r.nota_ideb > maxIdeb) maxIdeb = r.nota_ideb;
      if (r.gasto_per_capita < minGasto) minGasto = r.gasto_per_capita;
      if (r.gasto_per_capita > maxGasto) maxGasto = r.gasto_per_capita;
    }
    return { minIdeb, maxIdeb, minGasto, maxGasto };
  }, [yearEtapaRecords]);

  function getFillColor(codIbge: string): string {
    const record = activeByCode.get(codIbge);
    if (!record) return "#E9EEF4";

    if (colorMode === "quadrante") {
      return QUADRANT_COLORS[record.quadrante];
    }
    if (colorMode === "ideb") {
      const idx = getSequentialStep(
        record.nota_ideb,
        scaleBounds.minIdeb,
        scaleBounds.maxIdeb,
        IDEB_RAMP.length
      );
      return IDEB_RAMP[idx];
    }
    const idx = getSequentialStep(
      record.gasto_per_capita,
      scaleBounds.minGasto,
      scaleBounds.maxGasto,
      GASTO_RAMP.length
    );
    return GASTO_RAMP[idx];
  }

  const highlightedGeoms = useMemo(() => {
    if (!hasHighlight) return [];
    return mapData.municipios.filter((g) => highlightedIds.has(g.cod_ibge));
  }, [hasHighlight, highlightedIds]);

  const hoveredGeom = hoverState ? geomByCode.get(hoverState.codIbge) : undefined;
  const hoveredRecord = hoverState ? allByCode.get(hoverState.codIbge) : undefined;
  const hoveredCatalog = hoverState ? municipiosCatalog.get(hoverState.codIbge) : undefined;
  const hoveredInSlice = hoverState ? activeByCode.has(hoverState.codIbge) : false;

  return (
    <section className="rounded border border-[#E2E8F0] bg-[#FFFFFF] p-5">
      <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
            Mapa Territorial de Pernambuco ({selectedAno})
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            {selectedEtapa} (Rede Municipal). Passe o mouse para inspecionar ou
            clique em um município para abrir a ficha histórica.
          </p>
        </div>

        <div className="flex flex-col gap-1 self-start lg:items-end lg:self-auto">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
            Colorir mapa por
          </span>
          <div className="inline-flex rounded border border-[#CBD5E1] bg-[#F1F5F9] p-0.5">
            {(
              [
                { id: "quadrante", label: "Quadrantes" },
                { id: "ideb", label: "Nota IDEB" },
                { id: "gasto", label: "Gasto / hab." },
              ] as const
            ).map((mode) => {
              const active = colorMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setColorMode(mode.id)}
                  className={`cursor-pointer rounded px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4E89]/40 ${
                    active
                      ? "bg-[#1D4E89] text-white shadow-xs"
                      : "text-[#334155] hover:bg-white hover:text-[#0F172A]"
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        {colorMode === "quadrante" ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
              Filtrar quadrante:
            </span>
            {QUADRANT_ORDER.map((q) => {
              const active = selectedQuadrante === q;
              return (
                <button
                  key={q}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onQuadranteChange(active ? "Todos" : q)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold transition-all active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4E89]/40 ${
                    active
                      ? "border-[#0F172A] bg-[#0F172A] text-white shadow-xs"
                      : "border-[#CBD5E1] bg-white text-[#1E293B] shadow-[0_1px_2px_rgba(15,23,42,0.05)] hover:border-[#1D4E89] hover:bg-[#F8FAFC] hover:text-[#1D4E89]"
                  }`}
                >
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: QUADRANT_COLORS[q] }}
                  />
                  {q}
                </button>
              );
            })}
            <span className="ml-1 inline-flex items-center gap-1.5 border-l border-[#E2E8F0] pl-2.5 text-xs text-[#64748B]">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[#CBD5E1] bg-[#E9EEF4]" />
              Sem dado / fora do filtro
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
            <span className="font-medium text-[#0F172A]">
              {colorMode === "ideb"
                ? "Escala Nota IDEB:"
                : "Escala Gasto per Capita:"}
            </span>
            <div className="flex items-center gap-1.5 tabular-nums">
              <span>
                {colorMode === "ideb"
                  ? formatIdeb(scaleBounds.minIdeb)
                  : formatCurrency(scaleBounds.minGasto)}
              </span>
              <div className="flex overflow-hidden rounded-sm border border-[#CBD5E1]">
                {(colorMode === "ideb" ? IDEB_RAMP : GASTO_RAMP).map((color) => (
                  <span
                    key={color}
                    className="inline-block h-3 w-7"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
              <span>
                {colorMode === "ideb"
                  ? formatIdeb(scaleBounds.maxIdeb)
                  : formatCurrency(scaleBounds.maxGasto)}
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[#64748B]">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[#CBD5E1] bg-[#E9EEF4]" />
              Sem dado / fora do filtro
            </span>
          </div>
        )}
      </div>

      <div
        className="relative mt-4 w-full rounded border border-[#E2E8F0] bg-[#F8FAFC] p-2 sm:p-4"
        onMouseLeave={() => setHoverState(null)}
      >
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${mapData.width} ${mapData.height}`}
            role="img"
            aria-label={`Mapa coroplético dos municípios de Pernambuco em ${selectedAno}`}
            className="block h-auto w-full select-none"
          >
            <defs>
              <filter id="map-elevate" x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow
                  dx="0"
                  dy="1.5"
                  stdDeviation="2.2"
                  floodColor="#0F172A"
                  floodOpacity="0.22"
                />
              </filter>
            </defs>

            <g>
              {mapData.municipios.map((item) => {
                const isInSlice = activeByCode.has(item.cod_ibge);
                const isHighlighted = highlightedIds.has(item.cod_ibge);
                const dimmed = hasHighlight && !isHighlighted && isInSlice;

                return (
                  <path
                    key={item.cod_ibge}
                    d={item.d}
                    fill={getFillColor(item.cod_ibge)}
                    fillOpacity={dimmed ? 0.26 : 1}
                    stroke="#F8FAFC"
                    strokeWidth={0.65}
                    strokeLinejoin="round"
                    className="transition-opacity duration-150"
                    style={{ cursor: isInSlice ? "pointer" : "default" }}
                    onMouseMove={(e) => {
                      const rect =
                        e.currentTarget.ownerSVGElement?.parentElement?.getBoundingClientRect();
                      if (!rect) return;
                      setHoverState({
                        codIbge: item.cod_ibge,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                        containerWidth: rect.width,
                      });
                    }}
                    onClick={() => {
                      if (isInSlice) {
                        onSelectMunicipio(item.cod_ibge);
                      }
                    }}
                  />
                );
              })}
            </g>

            {/* Camada dedicada para o municipio sob o mouse (evita recorte de borda por vizinhos no SVG) */}
            {hoveredGeom && !highlightedIds.has(hoveredGeom.cod_ibge) && (
              <g className="pointer-events-none" filter="url(#map-elevate)">
                <path
                  d={hoveredGeom.d}
                  fill={getFillColor(hoveredGeom.cod_ibge)}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  style={{ filter: "brightness(1.08)" }}
                />
                <path
                  d={hoveredGeom.d}
                  fill="none"
                  stroke="#334155"
                  strokeWidth={0.9}
                  strokeLinejoin="round"
                />
              </g>
            )}

            {/* Camada superior para municipios selecionados ou encontrados na busca */}
            {highlightedGeoms.length > 0 && (
              <g className="pointer-events-none" filter="url(#map-elevate)">
                {highlightedGeoms.map((item) => (
                  <g key={`hl-${item.cod_ibge}`}>
                    <path
                      d={item.d}
                      fill={getFillColor(item.cod_ibge)}
                      stroke="#FFFFFF"
                      strokeWidth={2.4}
                      strokeLinejoin="round"
                    />
                    <path
                      d={item.d}
                      fill="none"
                      stroke="#334155"
                      strokeWidth={1.1}
                      strokeLinejoin="round"
                    />
                    {highlightedGeoms.length <= 3 && (
                      <circle
                        cx={item.cx}
                        cy={item.cy}
                        r={3}
                        fill="#FFFFFF"
                        stroke="#0F172A"
                        strokeWidth={1.5}
                      />
                    )}
                  </g>
                ))}
              </g>
            )}
          </svg>

          {/* Etiqueta editorial HTML (tipografia nitida sem contorno SVG) para ate 3 destaques */}
          {highlightedGeoms.length > 0 &&
            highlightedGeoms.length <= 3 &&
            highlightedGeoms.map((item) => {
              const record = activeByCode.get(item.cod_ibge);
              if (!record) return null;
              const leftPct = (item.cx / mapData.width) * 100;
              const topPct = (item.cy / mapData.height) * 100;
              const placeBelow = topPct < 18;

              return (
                <div
                  key={`tag-${item.cod_ibge}`}
                  className="pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0F172A] shadow-sm"
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    transform: placeBelow
                      ? "translate(-50%, 10px)"
                      : "translate(-50%, calc(-100% - 10px))",
                  }}
                >
                  {record.nome_municipio}
                </div>
              );
            })}
        </div>

        {hoverState && (
          <div
            className="pointer-events-none absolute z-20 w-60 rounded border border-[#CBD5E1] bg-[#FFFFFF] p-3 text-xs shadow-sm"
            style={{
              left:
                hoverState.x > hoverState.containerWidth * 0.62
                  ? Math.max(8, hoverState.x - 252)
                  : hoverState.x + 14,
              top: Math.max(8, hoverState.y - 16),
            }}
          >
            {hoveredRecord ? (
              <>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {hoveredRecord.nome_municipio}
                </p>
                <p className="text-[#475569]">{hoveredRecord.regiao}</p>
                <div className="mt-2 space-y-1 border-t border-[#E2E8F0] pt-2 tabular-nums">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#475569]">População (ref.):</span>
                    <span className="font-medium text-[#0F172A]">
                      {formatInteger(hoveredRecord.populacao_referencia)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#475569]">Gasto / hab.:</span>
                    <span className="font-semibold text-[#0F172A]">
                      {formatCurrency(hoveredRecord.gasto_per_capita)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#475569]">Nota IDEB:</span>
                    <span className="font-semibold text-[#1D4E89]">
                      {formatIdeb(hoveredRecord.nota_ideb)}
                    </span>
                  </div>
                  {hoveredRecord.variacao_ideb !== null && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#475569]">Var. ciclo ant.:</span>
                      <span className="font-medium text-[#0F172A]">
                        {formatSignedDelta(hoveredRecord.variacao_ideb)} pts
                      </span>
                    </div>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 pt-1">
                  <span
                    className={`inline-block rounded border px-2 py-0.5 text-[11px] font-medium ${QUADRANT_BADGE_CLASSES[hoveredRecord.quadrante]}`}
                  >
                    {hoveredRecord.quadrante}
                  </span>
                </div>
                {!hoveredInSlice && (
                  <p className="mt-1.5 text-[11px] text-[#64748B]">
                    Fora do filtro atual de região, porte ou quadrante.
                  </p>
                )}
              </>
            ) : (
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {hoveredCatalog?.nome_municipio ?? `Código IBGE ${hoverState.codIbge}`}
                </p>
                {hoveredCatalog && (
                  <p className="text-[#475569]">{hoveredCatalog.regiao}</p>
                )}
                <p className="mt-1.5 text-[#64748B]">
                  Sem nota municipal ou DCA declarada para {selectedEtapa} em{" "}
                  {selectedAno}.
                </p>
              </div>
            )}
          </div>
        )}

        <p className="mt-2 text-right text-[11px] text-[#64748B]">
          Malha territorial: IBGE (184 municípios continentais). Fernando de
          Noronha (Distrito Estadual) não possui DCA municipal.
        </p>
      </div>
    </section>
  );
}
