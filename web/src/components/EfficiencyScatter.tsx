import {
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BenchmarkRecord,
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

interface EfficiencyScatterProps {
  records: MunicipioRecord[];
  highlightedIds: Set<string>;
  hasHighlight: boolean;
  selectedTrajectory: MunicipioRecord[];
  benchmark: BenchmarkRecord | undefined;
  selectedAno: number;
  selectedEtapa: string;
  selectedQuadrante: Quadrante | "Todos";
  onQuadranteChange: (q: Quadrante | "Todos") => void;
  onSelectMunicipio: (codIbge: string) => void;
  onOpenProfile: (codIbge: string) => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: MunicipioRecord }>;
}

function ScatterTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;

  return (
    <div className="max-w-xs rounded border border-[#CBD5E1] bg-[#FFFFFF] p-3 text-xs shadow-sm">
      <p className="text-sm font-semibold text-[#0F172A]">
        {item.nome_municipio}
      </p>
      <p className="text-[#475569]">{item.regiao}</p>
      <div className="mt-2 space-y-1 border-t border-[#E2E8F0] pt-2 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-[#475569]">População (ref.):</span>
          <span className="font-medium text-[#0F172A]">
            {formatInteger(item.populacao_referencia)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#475569]">Gasto per capita:</span>
          <span className="font-semibold text-[#0F172A]">
            {formatCurrency(item.gasto_per_capita)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#475569]">Nota IDEB:</span>
          <span className="font-semibold text-[#1D4E89]">
            {formatIdeb(item.nota_ideb)}
          </span>
        </div>
        {item.variacao_ideb !== null && (
          <div className="flex justify-between gap-4">
            <span className="text-[#475569]">Variação ciclo ant.:</span>
            <span className="font-medium text-[#0F172A]">
              {formatSignedDelta(item.variacao_ideb)} pts
            </span>
          </div>
        )}
      </div>
      <div className="mt-2 pt-1">
        <span
          className={`inline-block rounded border px-2 py-0.5 text-[11px] font-medium ${QUADRANT_BADGE_CLASSES[item.quadrante]}`}
        >
          {item.quadrante}
        </span>
      </div>
    </div>
  );
}

interface HighlightDotProps {
  cx?: number;
  cy?: number;
  payload?: MunicipioRecord;
  showLabel: boolean;
}

function HighlightDot({ cx, cy, payload, showLabel }: HighlightDotProps) {
  if (cx === undefined || cy === undefined || !payload) return null;
  const fill = QUADRANT_COLORS[payload.quadrante];
  const labelLeft = payload.gasto_per_capita > 2800;

  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={8}
        fill={fill}
        stroke="#0F172A"
        strokeWidth={2.5}
      />
      {showLabel && (
        <text
          x={labelLeft ? cx - 12 : cx + 12}
          y={cy + 4}
          textAnchor={labelLeft ? "end" : "start"}
          fill="#0F172A"
          fontSize={12}
          fontWeight={600}
        >
          {payload.nome_municipio}
        </text>
      )}
    </g>
  );
}

function TrajectoryDot({
  cx,
  cy,
  payload,
  selectedAno,
}: {
  cx?: number;
  cy?: number;
  payload?: MunicipioRecord;
  selectedAno: number;
}) {
  if (cx === undefined || cy === undefined || !payload) return null;
  const isCurrent = payload.ano === selectedAno;
  const fill = isCurrent ? QUADRANT_COLORS[payload.quadrante] : "#FFFFFF";

  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={isCurrent ? 7.5 : 4.5}
        fill={fill}
        stroke={isCurrent ? "#0F172A" : "#334155"}
        strokeWidth={isCurrent ? 2.2 : 1.6}
      />
      <text
        x={cx}
        y={cy - (isCurrent ? 11 : 8)}
        textAnchor="middle"
        fill={isCurrent ? "#0F172A" : "#475569"}
        fontSize={isCurrent ? 11 : 10}
        fontWeight={isCurrent ? 700 : 500}
      >
        {payload.ano}
      </text>
    </g>
  );
}

export function EfficiencyScatter({
  records,
  highlightedIds,
  hasHighlight,
  selectedTrajectory,
  benchmark,
  selectedAno,
  selectedEtapa,
  selectedQuadrante,
  onQuadranteChange,
  onSelectMunicipio,
  onOpenProfile,
}: EfficiencyScatterProps) {
  const showTrajectory = selectedTrajectory.length >= 2;
  const regularPoints = hasHighlight
    ? records.filter((r) => !highlightedIds.has(r.cod_ibge))
    : records;
  const highlightedPoints =
    hasHighlight && !showTrajectory
      ? records.filter((r) => highlightedIds.has(r.cod_ibge))
      : [];

  const allPointsForDomain = showTrajectory
    ? [...records, ...selectedTrajectory]
    : records;

  const maxGasto = allPointsForDomain.reduce(
    (max, r) => (r.gasto_per_capita > max ? r.gasto_per_capita : max),
    2000
  );
  const xMax = Math.ceil((maxGasto + 250) / 500) * 500;

  const minIdeb = allPointsForDomain.reduce(
    (min, r) => (r.nota_ideb < min ? r.nota_ideb : min),
    4
  );
  const maxIdeb = allPointsForDomain.reduce(
    (max, r) => (r.nota_ideb > max ? r.nota_ideb : max),
    7
  );
  const yMin = Math.max(0, Math.floor((minIdeb - 0.4) * 2) / 2);
  const yMax = Math.min(10, Math.ceil((maxIdeb + 0.5) * 2) / 2);

  const bannerPoints = hasHighlight
    ? records.filter((r) => highlightedIds.has(r.cod_ibge))
    : [];

  return (
    <section className="rounded border border-[#E2E8F0] bg-[#FFFFFF] p-5">
      <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
            Matriz de Eficiência: Gasto per Capita x Nota do IDEB ({selectedAno})
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            {selectedEtapa} (Rede Municipal). Linhas tracejadas marcam a mediana
            estadual de gasto e a média estadual do IDEB.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {QUADRANT_ORDER.map((q) => {
            const active = selectedQuadrante === q;
            return (
              <button
                key={q}
                type="button"
                onClick={() => onQuadranteChange(active ? "Todos" : q)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:border-[#CBD5E1]"
                }`}
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: QUADRANT_COLORS[q] }}
                />
                {q}
              </button>
            );
          })}
        </div>
      </div>

      {hasHighlight && bannerPoints.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#334155]">
          <span className="font-semibold text-[#0F172A]">
            {showTrajectory
              ? `Trajetória ${selectedTrajectory[0].ano} a ${selectedTrajectory[selectedTrajectory.length - 1].ano}:`
              : `Destaque no gráfico (${bannerPoints.length}):`}
          </span>
          {bannerPoints.slice(0, 6).map((item) => (
            <button
              key={item.cod_ibge}
              type="button"
              onClick={() => onOpenProfile(item.cod_ibge)}
              className="cursor-pointer rounded border border-[#CBD5E1] bg-[#FFFFFF] px-2 py-0.5 tabular-nums text-[#0F172A] hover:border-[#1D4E89] hover:text-[#1D4E89]"
            >
              {item.nome_municipio}: {formatCurrency(item.gasto_per_capita)} |
              IDEB {formatIdeb(item.nota_ideb)} (ver ficha)
            </button>
          ))}
          {bannerPoints.length > 6 && (
            <span className="text-[#64748B]">
              +{bannerPoints.length - 6} municípios
            </span>
          )}
        </div>
      )}

      <div className="mt-4 h-[430px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 18, right: 24, bottom: 24, left: 8 }}>
            <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" />
            <XAxis
              type="number"
              dataKey="gasto_per_capita"
              name="Gasto per capita"
              domain={[0, xMax]}
              tickFormatter={(v: number) => `R$ ${formatInteger(v)}`}
              tick={{ fontSize: 12, fill: "#475569" }}
              stroke="#CBD5E1"
              label={{
                value: "Gasto liquidado per capita em Educação (R$)",
                position: "insideBottom",
                offset: -12,
                fill: "#475569",
                fontSize: 12,
              }}
            />
            <YAxis
              type="number"
              dataKey="nota_ideb"
              name="Nota IDEB"
              domain={[yMin, yMax]}
              tickFormatter={(v: number) => v.toFixed(1).replace(".", ",")}
              tick={{ fontSize: 12, fill: "#475569" }}
              stroke="#CBD5E1"
              label={{
                value: "Nota IDEB (Rede Municipal)",
                angle: -90,
                position: "insideLeft",
                offset: 8,
                fill: "#475569",
                fontSize: 12,
              }}
            />
            <Tooltip
              cursor={{ stroke: "#94A3B8", strokeDasharray: "3 3" }}
              content={<ScatterTooltip />}
            />

            {benchmark && (
              <ReferenceLine
                x={benchmark.mediana_estadual_gasto}
                stroke="#475569"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                ifOverflow="extendDomain"
                isFront
                label={{
                  value: `Mediana gasto: ${formatCurrency(benchmark.mediana_estadual_gasto)}`,
                  position: "insideTopRight",
                  fill: "#334155",
                  fontSize: 11,
                  fontWeight: 500,
                }}
              />
            )}
            {benchmark && (
              <ReferenceLine
                y={benchmark.media_estadual_ideb}
                stroke="#475569"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                ifOverflow="extendDomain"
                isFront
                label={{
                  value: `Média IDEB: ${formatIdeb(benchmark.media_estadual_ideb)}`,
                  position: "insideTopRight",
                  fill: "#334155",
                  fontSize: 11,
                  fontWeight: 500,
                }}
              />
            )}

            <Scatter
              name="Municípios"
              data={regularPoints}
              isAnimationActive={false}
              onClick={(entry) => {
                if (entry && entry.cod_ibge) {
                  onSelectMunicipio(String(entry.cod_ibge));
                }
              }}
            >
              {regularPoints.map((entry) => (
                <Cell
                  key={entry.cod_ibge}
                  fill={QUADRANT_COLORS[entry.quadrante]}
                  fillOpacity={hasHighlight ? 0.2 : 0.85}
                  stroke="#FFFFFF"
                  strokeWidth={0.8}
                  style={{ cursor: "pointer" }}
                />
              ))}
            </Scatter>

            {showTrajectory && (
              <Scatter
                name="Trajetória"
                data={selectedTrajectory}
                line={{ stroke: "#334155", strokeWidth: 1.75, strokeDasharray: "4 3" }}
                lineType="joint"
                isAnimationActive={false}
                onClick={(entry) => {
                  if (entry && entry.cod_ibge) {
                    onOpenProfile(String(entry.cod_ibge));
                  }
                }}
                shape={(props: unknown) => {
                  const p = props as {
                    cx?: number;
                    cy?: number;
                    payload?: MunicipioRecord;
                  };
                  return (
                    <TrajectoryDot
                      cx={p.cx}
                      cy={p.cy}
                      payload={p.payload}
                      selectedAno={selectedAno}
                    />
                  );
                }}
              />
            )}

            {highlightedPoints.length > 0 && (
              <Scatter
                name="Destaque"
                data={highlightedPoints}
                isAnimationActive={false}
                onClick={(entry) => {
                  if (entry && entry.cod_ibge) {
                    onOpenProfile(String(entry.cod_ibge));
                  }
                }}
                shape={(props: unknown) => {
                  const p = props as {
                    cx?: number;
                    cy?: number;
                    payload?: MunicipioRecord;
                  };
                  return (
                    <HighlightDot
                      cx={p.cx}
                      cy={p.cy}
                      payload={p.payload}
                      showLabel={highlightedPoints.length <= 5}
                    />
                  );
                }}
              />
            )}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
