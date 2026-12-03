import { useMemo, useState } from "react";
import rawDashboardData from "./data/dashboard_data.json";
import { EfficiencyScatter } from "./components/EfficiencyScatter";
import { FilterBar } from "./components/FilterBar";
import { KpiCards } from "./components/KpiCards";
import { MunicipalityProfile } from "./components/MunicipalityProfile";
import { MunicipalityTable } from "./components/MunicipalityTable";
import { PernambucoMap } from "./components/PernambucoMap";
import { RegionalComparison } from "./components/RegionalComparison";
import {
  DashboardData,
  PopulationBand,
  Quadrante,
  matchesPopulationBand,
  normalizeText,
} from "./types";

const dashboardData = rawDashboardData as DashboardData;
const ETAPAS_ORDENADAS = ["Anos Iniciais", "Anos Finais"];
const ANO_PADRAO =
  dashboardData.metadata.anos[dashboardData.metadata.anos.length - 1] ?? 2025;

export default function App() {
  const [selectedAno, setSelectedAno] = useState<number>(ANO_PADRAO);
  const [selectedEtapa, setSelectedEtapa] = useState<string>("Anos Iniciais");
  const [selectedRegiao, setSelectedRegiao] = useState<string>("Todas");
  const [selectedPorte, setSelectedPorte] = useState<PopulationBand>("Todos");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedQuadrante, setSelectedQuadrante] = useState<Quadrante | "Todos">(
    "Todos"
  );
  const [selectedCodIbge, setSelectedCodIbge] = useState<string | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);

  const yearEtapaRecords = useMemo(() => {
    return dashboardData.municipios.filter(
      (m) => m.ano === selectedAno && m.etapa_ensino === selectedEtapa
    );
  }, [selectedAno, selectedEtapa]);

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
    return dashboardData.benchmarks.find(
      (b) => b.ano === selectedAno && b.etapa_ensino === selectedEtapa
    );
  }, [selectedAno, selectedEtapa]);

  const regioesSlice = useMemo(() => {
    return dashboardData.regioes.filter(
      (r) => r.ano === selectedAno && r.etapa_ensino === selectedEtapa
    );
  }, [selectedAno, selectedEtapa]);

  const evolucaoSlice = useMemo(() => {
    return dashboardData.evolucao.filter((e) => e.etapa_ensino === selectedEtapa);
  }, [selectedEtapa]);

  const selectedTrajectory = useMemo(() => {
    const targetCod =
      selectedCodIbge ??
      (highlightedIds.size === 1 ? Array.from(highlightedIds)[0] : null);
    if (!targetCod) return [];
    return dashboardData.municipios
      .filter((m) => m.cod_ibge === targetCod && m.etapa_ensino === selectedEtapa)
      .sort((a, b) => a.ano - b.ano);
  }, [selectedCodIbge, highlightedIds, selectedEtapa]);

  const hasActiveFilters =
    selectedAno !== ANO_PADRAO ||
    selectedEtapa !== "Anos Iniciais" ||
    selectedRegiao !== "Todas" ||
    selectedPorte !== "Todos" ||
    searchQuery.trim() !== "" ||
    selectedQuadrante !== "Todos" ||
    selectedCodIbge !== null;

  function handleResetFilters() {
    setSelectedAno(ANO_PADRAO);
    setSelectedEtapa("Anos Iniciais");
    setSelectedRegiao("Todas");
    setSelectedPorte("Todos");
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

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="border-b border-[#E2E8F0] bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1D4E89]">
            Raio-X do Gasto Público em Pernambuco
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Mapa da Eficiência PE
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
            Cruzamento entre despesas municipais liquidadas na Função 12
            (Educação) e notas do IDEB na rede municipal entre 2019 e 2025.
            Fontes: INEP, SICONFI / Tesouro Nacional e IBGE / SIDRA.
          </p>
        </div>
      </header>

      <FilterBar
        anos={dashboardData.metadata.anos}
        etapas={ETAPAS_ORDENADAS}
        regioes={dashboardData.metadata.regioes}
        selectedAno={selectedAno}
        selectedEtapa={selectedEtapa}
        selectedRegiao={selectedRegiao}
        selectedPorte={selectedPorte}
        searchQuery={searchQuery}
        onAnoChange={(ano) => {
          setSelectedAno(ano);
          setSelectedCodIbge(null);
        }}
        onEtapaChange={(etapa) => {
          setSelectedEtapa(etapa);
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
        onSearchChange={(q) => {
          setSearchQuery(q);
          setSelectedCodIbge(null);
        }}
        onResetFilters={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <KpiCards
          records={sliceByContext}
          benchmark={benchmark}
          selectedAno={selectedAno}
          selectedRegiao={selectedRegiao}
          selectedPorte={selectedPorte}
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

      <MunicipalityProfile
        codIbge={isProfileOpen ? selectedCodIbge : null}
        allMunicipios={dashboardData.municipios}
        benchmarks={dashboardData.benchmarks}
        selectedAno={selectedAno}
        selectedEtapa={selectedEtapa}
        onClose={() => setIsProfileOpen(false)}
      />

      <footer className="mt-10 border-t border-[#E2E8F0] bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-6 text-xs leading-relaxed text-[#475569] sm:px-6 lg:px-8">
          <p className="font-semibold text-[#0F172A]">
            Notas Metodológicas e Fontes Oficiais
          </p>
          <p className="mt-1.5">
            <strong>Fontes:</strong> IDEB por município, Rede Municipal (INEP,
            divulgação 2025); Declaração de Contas Anuais (DCA-Anexo I-E, Função
            12 Educação, despesa liquidada, SICONFI / Tesouro Nacional);
            Estimativas populacionais 2019, 2021 e 2025 (IBGE/SIDRA tabela 6579)
            e Censo Demográfico 2022 (IBGE/SIDRA tabela 4714).
          </p>
          <p className="mt-1.5">
            <strong>Ressalvas da base pública:</strong> (1) recorte restrito à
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
