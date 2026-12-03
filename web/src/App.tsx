import { useEffect, useMemo, useState } from "react";
import rawDashboardData from "./data/dashboard_data.json";
import { EfficiencyScatter } from "./components/EfficiencyScatter";
import { ExecutiveHighlights } from "./components/ExecutiveHighlights";
import { FilterBar } from "./components/FilterBar";
import { KpiCards } from "./components/KpiCards";
import { MunicipalityProfile } from "./components/MunicipalityProfile";
import { MunicipalityTable } from "./components/MunicipalityTable";
import { PernambucoMap } from "./components/PernambucoMap";
import { RegionalComparison } from "./components/RegionalComparison";
import { CityCatalogItem, VersusModal } from "./components/VersusModal";
import {
  DashboardData,
  POPULATION_BANDS,
  PopulationBand,
  QUADRANT_COLORS,
  QUADRANT_ORDER,
  Quadrante,
  formatCurrency,
  formatIdeb,
  matchesPopulationBand,
  normalizeText,
} from "./types";

const dashboardData = rawDashboardData as DashboardData;
const ETAPAS_ORDENADAS = ["Anos Iniciais", "Anos Finais"];
const ANO_PADRAO =
  dashboardData.metadata.anos[dashboardData.metadata.anos.length - 1] ?? 2025;

const DEFAULT_VERSUS_CODES = ["2611606", "2609600", "2607901"];

function readInitialFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search);

  const rawAno = Number(params.get("ano"));
  const ano = dashboardData.metadata.anos.includes(rawAno) ? rawAno : ANO_PADRAO;

  const rawEtapa = params.get("etapa");
  const etapa =
    rawEtapa === "af" || rawEtapa === "Anos Finais"
      ? "Anos Finais"
      : "Anos Iniciais";

  const rawRegiao = params.get("regiao");
  const regiao =
    rawRegiao && dashboardData.metadata.regioes.includes(rawRegiao)
      ? rawRegiao
      : "Todas";

  const rawPorte = params.get("porte") as PopulationBand | null;
  const validPortes = new Set(POPULATION_BANDS.map((b) => b.id));
  const porte: PopulationBand =
    rawPorte && validPortes.has(rawPorte) ? rawPorte : "Todos";

  const rawQuadrante = params.get("quadrante") as Quadrante | null;
  const quadrante: Quadrante | "Todos" =
    rawQuadrante && QUADRANT_ORDER.includes(rawQuadrante)
      ? rawQuadrante
      : "Todos";

  const busca = params.get("busca") ?? "";

  const rawMun = params.get("mun");
  const munExists =
    rawMun && dashboardData.municipios.some((m) => m.cod_ibge === rawMun);
  const mun = munExists ? rawMun : null;

  const ipca = params.get("ipca") === "1";

  const rawVersus = params.get("versus");
  const validCodes = new Set(dashboardData.municipios.map((m) => m.cod_ibge));
  const parsedVersus = rawVersus
    ? rawVersus
        .split(",")
        .map((c) => c.trim())
        .filter((c) => validCodes.has(c))
        .slice(0, 3)
    : [];

  return {
    ano,
    etapa,
    regiao,
    porte,
    quadrante,
    busca,
    mun,
    ipca,
    versusCodes:
      parsedVersus.length >= 2 ? parsedVersus : DEFAULT_VERSUS_CODES,
    versusOpen: parsedVersus.length >= 2,
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export default function App() {
  const initialState = useMemo(() => readInitialFiltersFromUrl(), []);

  const [selectedAno, setSelectedAno] = useState<number>(initialState.ano);
  const [selectedEtapa, setSelectedEtapa] = useState<string>(initialState.etapa);
  const [selectedRegiao, setSelectedRegiao] = useState<string>(initialState.regiao);
  const [selectedPorte, setSelectedPorte] = useState<PopulationBand>(
    initialState.porte
  );
  const [deflateIpca, setDeflateIpca] = useState<boolean>(initialState.ipca);
  const [searchQuery, setSearchQuery] = useState<string>(initialState.busca);
  const [selectedQuadrante, setSelectedQuadrante] = useState<Quadrante | "Todos">(
    initialState.quadrante
  );
  const [selectedCodIbge, setSelectedCodIbge] = useState<string | null>(
    initialState.mun
  );
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(
    initialState.mun !== null && !initialState.versusOpen
  );
  const [versusCodes, setVersusCodes] = useState<string[]>(
    initialState.versusCodes
  );
  const [isVersusOpen, setIsVersusOpen] = useState<boolean>(
    initialState.versusOpen
  );
  const [linkCopied, setLinkCopied] = useState<boolean>(false);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedAno !== ANO_PADRAO) params.set("ano", String(selectedAno));
    if (selectedEtapa === "Anos Finais") params.set("etapa", "af");
    if (selectedRegiao !== "Todas") params.set("regiao", selectedRegiao);
    if (selectedPorte !== "Todos") params.set("porte", selectedPorte);
    if (deflateIpca) params.set("ipca", "1");
    if (selectedQuadrante !== "Todos") params.set("quadrante", selectedQuadrante);
    if (searchQuery.trim() !== "") params.set("busca", searchQuery.trim());
    if (isVersusOpen && versusCodes.length >= 2) {
      params.set("versus", versusCodes.join(","));
    } else if (selectedCodIbge) {
      params.set("mun", selectedCodIbge);
    }

    const qs = params.toString();
    const nextUrl = qs
      ? `${window.location.pathname}?${qs}`
      : window.location.pathname;
    window.history.replaceState(null, "", nextUrl);
  }, [
    selectedAno,
    selectedEtapa,
    selectedRegiao,
    selectedPorte,
    deflateIpca,
    selectedQuadrante,
    searchQuery,
    selectedCodIbge,
    isVersusOpen,
    versusCodes,
  ]);

  const activeData = useMemo<DashboardData>(() => {
    if (!deflateIpca) return dashboardData;
    const fatores = dashboardData.metadata.ipca_fatores_2025;
    const getFator = (ano: number) => fatores[String(ano)] ?? 1;

    const municipios = dashboardData.municipios.map((m) => {
      const f = getFator(m.ano);
      return {
        ...m,
        despesa_empenhada: round2(m.despesa_empenhada * f),
        despesa_liquidada: round2(m.despesa_liquidada * f),
        gasto_per_capita: round2(m.gasto_per_capita * f),
        media_estadual_gasto: round2(m.media_estadual_gasto * f),
        mediana_estadual_gasto: round2(m.mediana_estadual_gasto * f),
      };
    });

    const benchmarks = dashboardData.benchmarks.map((b) => {
      const f = getFator(b.ano);
      return {
        ...b,
        investimento_total: round2(b.investimento_total * f),
        media_estadual_gasto: round2(b.media_estadual_gasto * f),
        mediana_estadual_gasto: round2(b.mediana_estadual_gasto * f),
      };
    });

    const regioes = dashboardData.regioes.map((r) => {
      const f = getFator(r.ano);
      return {
        ...r,
        investimento_total: round2(r.investimento_total * f),
        gasto_per_capita_medio: round2(r.gasto_per_capita_medio * f),
        gasto_per_capita_ponderado: round2(r.gasto_per_capita_ponderado * f),
      };
    });

    const evolucao = dashboardData.evolucao.map((e) => {
      const fIni = getFator(e.ano_inicial);
      const fFim = getFator(e.ano_final);
      const gastoIni = round2(e.gasto_per_capita_inicial * fIni);
      const gastoFim = round2(e.gasto_per_capita_final * fFim);
      const varPct =
        gastoIni > 0
          ? Math.round(((gastoFim - gastoIni) / gastoIni) * 1000) / 10
          : 0;
      return {
        ...e,
        gasto_per_capita_inicial: gastoIni,
        gasto_per_capita_final: gastoFim,
        variacao_gasto_pct: varPct,
      };
    });

    const subfuncoes: DashboardData["subfuncoes"] = {};
    for (const [key, item] of Object.entries(dashboardData.subfuncoes)) {
      const ano = Number(key.split("_")[1]);
      const f = getFator(ano);
      subfuncoes[key] = {
        ...item,
        fundamental: round2(item.fundamental * f),
        infantil: round2(item.infantil * f),
        administracao: round2(item.administracao * f),
        outras: round2(item.outras * f),
      };
    }

    return {
      ...dashboardData,
      municipios,
      benchmarks,
      regioes,
      evolucao,
      subfuncoes,
    };
  }, [deflateIpca]);

  function handleCopyLink() {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 2000);
  }

  const yearEtapaRecords = useMemo(() => {
    return activeData.municipios.filter(
      (m) => m.ano === selectedAno && m.etapa_ensino === selectedEtapa
    );
  }, [activeData, selectedAno, selectedEtapa]);

  const municipiosCatalog = useMemo(() => {
    const map = new Map<string, { nome_municipio: string; regiao: string }>();
    for (const m of dashboardData.municipios) {
      if (!map.has(m.cod_ibge)) {
        map.set(m.cod_ibge, {
          nome_municipio: m.nome_municipio,
          regiao: m.regiao,
        });
      }
    }
    return map;
  }, []);

  const municipiosCatalogList = useMemo<CityCatalogItem[]>(() => {
    return Array.from(municipiosCatalog.entries())
      .map(([cod_ibge, info]) => ({
        cod_ibge,
        nome_municipio: info.nome_municipio,
        regiao: info.regiao,
      }))
      .sort((a, b) => a.nome_municipio.localeCompare(b.nome_municipio, "pt-BR"));
  }, [municipiosCatalog]);

  const sliceByContext = useMemo(() => {
    return yearEtapaRecords.filter((m) => {
      if (selectedRegiao !== "Todas" && m.regiao !== selectedRegiao) return false;
      if (!matchesPopulationBand(m.populacao_referencia, selectedPorte)) return false;
      return true;
    });
  }, [yearEtapaRecords, selectedRegiao, selectedPorte]);

  const scatterRecords = useMemo(() => {
    if (selectedQuadrante === "Todos") return sliceByContext;
    return sliceByContext.filter((m) => m.quadrante === selectedQuadrante);
  }, [sliceByContext, selectedQuadrante]);

  const normalizedQuery = normalizeText(searchQuery);

  const highlightedIds = useMemo(() => {
    const ids = new Set<string>();
    if (normalizedQuery) {
      for (const m of scatterRecords) {
        if (normalizeText(m.nome_municipio).includes(normalizedQuery)) {
          ids.add(m.cod_ibge);
        }
      }
    }
    if (selectedCodIbge) {
      ids.add(selectedCodIbge);
    }
    return ids;
  }, [scatterRecords, normalizedQuery, selectedCodIbge]);

  const tableRecords = useMemo(() => {
    return scatterRecords.filter((m) => {
      if (!normalizedQuery) return true;
      return normalizeText(m.nome_municipio).includes(normalizedQuery);
    });
  }, [scatterRecords, normalizedQuery]);

  const benchmark = useMemo(() => {
    return activeData.benchmarks.find(
      (b) => b.ano === selectedAno && b.etapa_ensino === selectedEtapa
    );
  }, [activeData, selectedAno, selectedEtapa]);

  const regioesSlice = useMemo(() => {
    return activeData.regioes.filter(
      (r) => r.ano === selectedAno && r.etapa_ensino === selectedEtapa
    );
  }, [activeData, selectedAno, selectedEtapa]);

  const evolucaoSlice = useMemo(() => {
    return activeData.evolucao.filter((e) => e.etapa_ensino === selectedEtapa);
  }, [activeData, selectedEtapa]);

  const selectedTrajectory = useMemo(() => {
    const targetCod =
      selectedCodIbge ??
      (highlightedIds.size === 1 ? Array.from(highlightedIds)[0] : null);
    if (!targetCod) return [];
    return activeData.municipios
      .filter((m) => m.cod_ibge === targetCod && m.etapa_ensino === selectedEtapa)
      .sort((a, b) => a.ano - b.ano);
  }, [activeData, selectedCodIbge, highlightedIds, selectedEtapa]);

  const selectedRecord = useMemo(() => {
    if (!selectedCodIbge) return null;
    return (
      yearEtapaRecords.find((m) => m.cod_ibge === selectedCodIbge) ??
      activeData.municipios.find((m) => m.cod_ibge === selectedCodIbge) ??
      null
    );
  }, [selectedCodIbge, yearEtapaRecords, activeData.municipios]);

  const activeFilterCount =
    (selectedAno !== ANO_PADRAO ? 1 : 0) +
    (selectedRegiao !== "Todas" ? 1 : 0) +
    (selectedPorte !== "Todos" ? 1 : 0) +
    (deflateIpca ? 1 : 0) +
    (selectedQuadrante !== "Todos" ? 1 : 0) +
    (searchQuery.trim() !== "" ? 1 : 0);

  const hasActiveFilters =
    activeFilterCount > 0 ||
    selectedEtapa !== "Anos Iniciais" ||
    selectedCodIbge !== null;

  function handleResetFilters() {
    setSelectedAno(ANO_PADRAO);
    setSelectedEtapa("Anos Iniciais");
    setSelectedRegiao("Todas");
    setSelectedPorte("Todos");
    setDeflateIpca(false);
    setSearchQuery("");
    setSelectedQuadrante("Todos");
    setSelectedCodIbge(null);
    setIsProfileOpen(false);
  }

  function handleSelectMunicipio(codIbge: string) {
    setSelectedCodIbge(codIbge);
    setIsProfileOpen(true);
  }

  function handleSelectMunicipioName(nome: string) {
    const found = yearEtapaRecords.find((m) => m.nome_municipio === nome);
    if (found) {
      setSelectedCodIbge(found.cod_ibge);
      setIsProfileOpen(true);
    } else {
      setSearchQuery(nome);
      setSelectedCodIbge(null);
    }
  }

  function handleCompareWithCity(codIbge: string) {
    const partner = codIbge === "2611606" ? "2609600" : "2611606";
    setVersusCodes([codIbge, partner]);
    setIsProfileOpen(false);
    setIsVersusOpen(true);
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A]">
      <header className="border-b border-[#F1F5F9] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex flex-wrap items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1D4E89] shadow-xs">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
              >
                <line
                  x1="12"
                  y1="3"
                  x2="12"
                  y2="21"
                  stroke="#93C5FD"
                  strokeWidth="1.2"
                  strokeDasharray="2 2"
                />
                <line
                  x1="3"
                  y1="12"
                  x2="21"
                  y2="12"
                  stroke="#93C5FD"
                  strokeWidth="1.2"
                  strokeDasharray="2 2"
                />
                <circle cx="7.5" cy="7.5" r="2.4" fill="#6EE7B7" />
                <circle cx="16.5" cy="7.5" r="2.4" fill="#FFFFFF" />
                <circle cx="16.5" cy="16.5" r="2.4" fill="#FCA5A5" />
                <circle cx="7.5" cy="16.5" r="2" fill="#CBD5E1" />
              </svg>
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#0F172A]">
                Mapa da Eficiência PE
              </h1>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4E89]">
                Dados oficiais · 2019 a 2025
              </p>
            </div>

            <div className="hidden h-8 w-px bg-[#E5E7EB] sm:block" />

            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-[#0F172A]">
                Gastos Municipais em Educação e IDEB
              </p>
              <p className="text-xs text-[#64748B]">
                Rede municipal de Pernambuco · INEP, SICONFI e IBGE
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => {
                setIsProfileOpen(false);
                setIsVersusOpen(true);
              }}
              className="cursor-pointer rounded-full border border-[#CBD5E1] bg-white px-4 py-1.5 text-xs font-semibold text-[#1D4E89] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[#1D4E89] hover:bg-[#F8FAFC] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4E89]/30"
            >
              Comparar cidades
            </button>

            <div className="inline-flex rounded-full border border-[#E2E8F0] bg-[#F1F5F9] p-1">
              {ETAPAS_ORDENADAS.map((etapa) => {
                const active = etapa === selectedEtapa;
                return (
                  <button
                    key={etapa}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedEtapa(etapa);
                      setSelectedCodIbge(null);
                    }}
                    className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4E89]/30 ${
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
          </div>
        </div>
      </header>

      <FilterBar
        anos={dashboardData.metadata.anos}
        regioes={dashboardData.metadata.regioes}
        selectedAno={selectedAno}
        selectedRegiao={selectedRegiao}
        selectedPorte={selectedPorte}
        deflateIpca={deflateIpca}
        searchQuery={searchQuery}
        onAnoChange={(ano) => {
          setSelectedAno(ano);
          setSelectedCodIbge(null);
        }}
        onRegiaoChange={(regiao) => {
          setSelectedRegiao(regiao);
          setSelectedCodIbge(null);
        }}
        onPorteChange={(porte) => {
          setSelectedPorte(porte);
          setSelectedCodIbge(null);
        }}
        onDeflateIpcaChange={setDeflateIpca}
        onSearchChange={(q) => {
          setSearchQuery(q);
          setSelectedCodIbge(null);
        }}
        onResetFilters={handleResetFilters}
        onCopyLink={handleCopyLink}
        linkCopied={linkCopied}
        hasActiveFilters={hasActiveFilters}
        activeFilterCount={activeFilterCount}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <KpiCards
          records={sliceByContext}
          benchmark={benchmark}
          selectedAno={selectedAno}
          selectedRegiao={selectedRegiao}
          selectedPorte={selectedPorte}
          deflateIpca={deflateIpca}
        />

        <PernambucoMap
          yearEtapaRecords={yearEtapaRecords}
          activeRecords={scatterRecords}
          municipiosCatalog={municipiosCatalog}
          highlightedIds={highlightedIds}
          hasHighlight={normalizedQuery.length > 0 || selectedCodIbge !== null}
          selectedAno={selectedAno}
          selectedEtapa={selectedEtapa}
          selectedQuadrante={selectedQuadrante}
          onQuadranteChange={setSelectedQuadrante}
          onSelectMunicipio={handleSelectMunicipio}
        />

        <ExecutiveHighlights
          records={sliceByContext}
          allMunicipios={activeData.municipios}
          anos={dashboardData.metadata.anos}
          selectedAno={selectedAno}
          selectedEtapa={selectedEtapa}
          selectedRegiao={selectedRegiao}
          selectedPorte={selectedPorte}
          benchmark={benchmark}
          onAnoChange={(ano) => {
            setSelectedAno(ano);
            setSelectedCodIbge(null);
          }}
          onSelectMunicipio={handleSelectMunicipio}
        />

        <EfficiencyScatter
          records={scatterRecords}
          highlightedIds={highlightedIds}
          hasHighlight={normalizedQuery.length > 0 || selectedCodIbge !== null}
          searchQuery={searchQuery}
          selectedTrajectory={selectedTrajectory}
          benchmark={benchmark}
          selectedAno={selectedAno}
          selectedEtapa={selectedEtapa}
          selectedQuadrante={selectedQuadrante}
          onQuadranteChange={setSelectedQuadrante}
          onSelectMunicipio={handleSelectMunicipio}
          onOpenProfile={handleSelectMunicipio}
          onClearHighlight={() => {
            setSelectedCodIbge(null);
            setIsProfileOpen(false);
            setSearchQuery("");
          }}
        />

        <RegionalComparison
          regioesData={regioesSlice}
          evolucaoData={evolucaoSlice}
          selectedAno={selectedAno}
          selectedEtapa={selectedEtapa}
          selectedRegiao={selectedRegiao}
          selectedPorte={selectedPorte}
          onSelectRegiao={(reg) => {
            setSelectedRegiao(reg);
            setSelectedCodIbge(null);
          }}
          onSelectMunicipioName={handleSelectMunicipioName}
        />

        <MunicipalityTable
          records={tableRecords}
          allSliceRecords={sliceByContext}
          selectedAno={selectedAno}
          selectedEtapa={selectedEtapa}
          selectedQuadrante={selectedQuadrante}
          selectedCodIbge={selectedCodIbge}
          onQuadranteChange={setSelectedQuadrante}
          onRowClick={handleSelectMunicipio}
        />
      </main>

      {selectedRecord && !isProfileOpen && !isVersusOpen && (
        <div
          role="region"
          aria-label="Município selecionado"
          className="fixed bottom-5 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-full border border-[#CBD5E1] bg-white px-4 py-2 shadow-xl">
            <div className="flex min-w-0 items-center gap-2.5 text-xs">
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: QUADRANT_COLORS[selectedRecord.quadrante],
                }}
              />
              <span className="truncate font-bold text-[#0F172A]">
                {selectedRecord.nome_municipio}
              </span>
              <span className="hidden text-[#CBD5E1] sm:inline">|</span>
              <span className="hidden tabular-nums text-[#475569] sm:inline">
                IDEB{" "}
                <strong className="text-[#1D4E89]">
                  {formatIdeb(selectedRecord.nota_ideb)}
                </strong>
              </span>
              <span className="hidden text-[#CBD5E1] md:inline">·</span>
              <span className="hidden tabular-nums text-[#475569] md:inline">
                {formatCurrency(selectedRecord.gasto_per_capita)}/hab.
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsProfileOpen(true)}
                className="cursor-pointer rounded-full bg-[#1D4E89] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#163C6B] active:translate-y-px"
              >
                Abrir ficha
              </button>
              <button
                type="button"
                onClick={() => handleCompareWithCity(selectedRecord.cod_ibge)}
                className="cursor-pointer rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] transition-colors hover:border-[#1D4E89] hover:text-[#1D4E89]"
              >
                Comparar
              </button>
              <button
                type="button"
                onClick={() => setSelectedCodIbge(null)}
                aria-label="Limpar município selecionado"
                title="Limpar seleção"
                className="cursor-pointer rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-bold text-[#64748B] transition-colors hover:border-[#CBD5E1] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      )}

      <MunicipalityProfile
        codIbge={isProfileOpen ? selectedCodIbge : null}
        allMunicipios={activeData.municipios}
        benchmarks={activeData.benchmarks}
        subfuncoes={activeData.subfuncoes}
        selectedAno={selectedAno}
        selectedEtapa={selectedEtapa}
        deflateIpca={deflateIpca}
        onCompareWithCity={handleCompareWithCity}
        onCopyLink={handleCopyLink}
        linkCopied={linkCopied}
        onClose={() => setIsProfileOpen(false)}
      />

      <VersusModal
        isOpen={isVersusOpen}
        selectedCodes={versusCodes}
        catalog={municipiosCatalogList}
        allMunicipios={activeData.municipios}
        benchmarks={activeData.benchmarks}
        subfuncoes={activeData.subfuncoes}
        selectedAno={selectedAno}
        selectedEtapa={selectedEtapa}
        deflateIpca={deflateIpca}
        linkCopied={linkCopied}
        onChangeCodes={setVersusCodes}
        onCopyLink={handleCopyLink}
        onClose={() => setIsVersusOpen(false)}
      />

      <footer className="mt-10 border-t border-[#E5E7EB] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 text-xs leading-relaxed text-[#64748B] sm:px-6 lg:px-8">
          <p className="font-semibold text-[#0F172A]">
            Notas Metodológicas e Fontes Oficiais
          </p>
          <p className="mt-1.5">
            <strong className="text-[#334155]">Fontes:</strong> IDEB por município, Rede Municipal (INEP,
            divulgação 2025); Declaração de Contas Anuais (DCA-Anexo I-E, Função
            12 Educação e subfunções, despesa liquidada, SICONFI / Tesouro Nacional);
            Estimativas populacionais 2019, 2021 e 2025 (IBGE/SIDRA tabela 6579),
            Censo Demográfico 2022 (IBGE/SIDRA tabela 4714) e IPCA mensal
            (IBGE/SIDRA tabela 1737, média anual utilizada na opção de correção
            para R$ de 2025).
          </p>
          <p className="mt-1.5">
            <strong className="text-[#334155]">Ressalvas da base pública:</strong> (1) recorte restrito à
            rede municipal para coerência com o orçamento das prefeituras; (2)
            como o IBGE não publicou estimativa populacional municipal em 2023,
            adotou-se o Censo 2022 como denominador do gasto per capita nesse
            ciclo; (3) Fernando de Noronha não integra o cruzamento por ser
            distrito estadual sem DCA municipal, e eventuais ausências de
            declaração no SICONFI são mantidas sem imputação; (4) o primeiro
            ciclo de metas oficiais do IDEB encerrou-se em 2021, não havendo
            projeção oficial para 2023 e 2025.
          </p>
        </div>
      </footer>
    </div>
  );
}
