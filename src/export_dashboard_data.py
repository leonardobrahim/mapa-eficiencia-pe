from decimal import Decimal
import json
import math
import os
from pathlib import Path
from urllib.parse import quote_plus

from dotenv import load_dotenv
import pandas as pd
from sqlalchemy import create_engine, text

BASE_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = BASE_DIR / "data" / "raw"
OUTPUT_PATH = BASE_DIR / "data" / "processed" / "dashboard_data.json"
WEB_OUTPUT_PATH = BASE_DIR / "web" / "src" / "data" / "dashboard_data.json"


def criar_engine():
    load_dotenv(BASE_DIR / ".env")
    user = quote_plus(os.getenv("DB_USER", ""))
    password = quote_plus(os.getenv("DB_PASSWORD", ""))
    host = os.getenv("DB_HOST", "127.0.0.1")
    port = os.getenv("DB_PORT", "3306")
    database = os.getenv("DB_NAME", "mapa_eficiencia_pe")
    url = f"mysql+pymysql://{user}:{password}@{host}:{port}/{database}?charset=utf8mb4"
    return create_engine(url)


def normalizar_valor(valor):
    if valor is None:
        return None
    if isinstance(valor, Decimal):
        return float(valor)
    if isinstance(valor, float) and math.isnan(valor):
        return None
    return valor


def consultar_registros(conn, sql: str) -> list[dict]:
    resultado = conn.execute(text(sql))
    colunas = list(resultado.keys())
    return [
        {col: normalizar_valor(val) for col, val in zip(colunas, linha)}
        for linha in resultado.fetchall()
    ]


def calcular_fatores_ipca_2025() -> dict[str, float]:
    # Usa a media anual do numero-indice do IPCA (SIDRA 1737) para trazer despesas a R$ de 2025.
    df = pd.read_csv(RAW_DIR / "ibge_ipca_mensal.csv", dtype={"D3C": str})
    df["ano"] = df["D3C"].str[:4].astype(int)
    df["indice"] = pd.to_numeric(df["V"], errors="coerce")
    medias = df.groupby("ano")["indice"].mean()
    base_2025 = float(medias.loc[2025])
    return {
        str(int(ano)): round(base_2025 / float(media), 6)
        for ano, media in medias.items()
    }


def calcular_composicao_subfuncoes() -> dict[str, dict]:
    df = pd.read_csv(RAW_DIR / "siconfi_dca_educacao_pe.csv", dtype={"cod_ibge": str})
    df["cod_ibge"] = df["cod_ibge"].str.strip().str.zfill(7)
    df["exercicio"] = pd.to_numeric(df["exercicio"], errors="coerce").astype(int)
    df["valor"] = pd.to_numeric(df["valor"], errors="coerce").fillna(0.0)

    liq = df[df["coluna"] == "Despesas Liquidadas"].copy()
    totais = (
        liq[liq["conta"].str.strip() == "12 - Educação"]
        .set_index(["cod_ibge", "exercicio"])["valor"]
        .to_dict()
    )

    sub_map: dict[tuple[str, int], dict[str, float]] = {}
    for _, row in liq.iterrows():
        conta = str(row["conta"]).strip()
        chave = (row["cod_ibge"], int(row["exercicio"]))
        if chave not in totais:
            continue
        bucket = sub_map.setdefault(
            chave, {"fundamental": 0.0, "infantil": 0.0, "administracao": 0.0}
        )
        if conta.startswith("12.361"):
            bucket["fundamental"] += float(row["valor"])
        elif conta.startswith("12.365"):
            bucket["infantil"] += float(row["valor"])
        elif conta.startswith("12.122"):
            bucket["administracao"] += float(row["valor"])

    resultado: dict[str, dict] = {}
    for (cod_ibge, ano), total in totais.items():
        if total <= 0:
            continue
        vals = sub_map.get(
            (cod_ibge, ano), {"fundamental": 0.0, "infantil": 0.0, "administracao": 0.0}
        )
        fund = round(vals["fundamental"], 2)
        inf = round(vals["infantil"], 2)
        adm = round(vals["administracao"], 2)
        # Inclui EJA, Educacao Especial, Ensino Superior/Medio/Basico e "Demais Subfuncoes" do SICONFI.
        outras = round(max(0.0, total - (fund + inf + adm)), 2)

        resultado[f"{cod_ibge}_{ano}"] = {
            "fundamental": fund,
            "infantil": inf,
            "administracao": adm,
            "outras": outras,
            "fundamental_pct": round(100.0 * fund / total, 1),
            "infantil_pct": round(100.0 * inf / total, 1),
            "administracao_pct": round(100.0 * adm / total, 1),
            "outras_pct": round(100.0 * outras / total, 1),
        }

    return resultado


def main() -> None:
    engine = criar_engine()

    with engine.connect() as conn:
        municipios = consultar_registros(
            conn,
            """
            SELECT
                cod_ibge,
                nome_municipio,
                regiao,
                populacao,
                ano,
                etapa_ensino,
                despesa_empenhada,
                despesa_liquidada,
                populacao_referencia,
                gasto_per_capita,
                nota_ideb,
                meta_ideb,
                variacao_ideb,
                atingiu_meta,
                media_estadual_gasto,
                media_estadual_ideb,
                mediana_estadual_gasto,
                mediana_estadual_ideb,
                ranking_ideb,
                ranking_gasto_per_capita,
                percentil_gasto,
                percentil_ideb,
                indice_eficiencia_relativa,
                quadrante
            FROM vw_eficiencia_educacao
            ORDER BY ano, etapa_ensino, nome_municipio
            """,
        )

        regioes = consultar_registros(
            conn,
            """
            SELECT
                ano,
                etapa_ensino,
                regiao,
                total_municipios,
                populacao_total,
                investimento_total,
                gasto_per_capita_medio,
                gasto_per_capita_ponderado,
                nota_ideb_media,
                pct_atingiu_meta,
                qtd_alta_eficiencia,
                qtd_alto_investimento_retorno,
                qtd_alerta_ineficiencia,
                qtd_baixo_investimento_retorno
            FROM vw_resumo_regioes
            ORDER BY ano, etapa_ensino, regiao
            """,
        )

        evolucao = consultar_registros(
            conn,
            """
            SELECT
                cod_ibge,
                nome_municipio,
                regiao,
                populacao,
                etapa_ensino,
                ano_inicial,
                ano_final,
                gasto_per_capita_inicial,
                gasto_per_capita_final,
                variacao_gasto_pct,
                nota_ideb_inicial,
                nota_ideb_final,
                variacao_nota,
                quadrante_inicial,
                quadrante_final
            FROM vw_evolucao_2019_2025
            ORDER BY etapa_ensino, nome_municipio
            """,
        )

        benchmarks = consultar_registros(
            conn,
            """
            SELECT
                ano,
                etapa_ensino,
                COUNT(*) AS total_municipios,
                ROUND(SUM(despesa_liquidada), 2) AS investimento_total,
                MAX(media_estadual_gasto) AS media_estadual_gasto,
                MAX(media_estadual_ideb) AS media_estadual_ideb,
                MAX(mediana_estadual_gasto) AS mediana_estadual_gasto,
                MAX(mediana_estadual_ideb) AS mediana_estadual_ideb,
                ROUND(100.0 * SUM(atingiu_meta) / NULLIF(COUNT(meta_ideb), 0), 1) AS pct_atingiu_meta
            FROM vw_eficiencia_educacao
            GROUP BY ano, etapa_ensino
            ORDER BY ano, etapa_ensino
            """,
        )

    ipca_fatores = calcular_fatores_ipca_2025()
    subfuncoes = calcular_composicao_subfuncoes()

    payload = {
        "metadata": {
            "fonte": "INEP (IDEB Rede Municipal), SICONFI (DCA Funcao 12 Educacao) e IBGE (SIDRA)",
            "anos": sorted({r["ano"] for r in municipios}),
            "etapas": sorted({r["etapa_ensino"] for r in municipios}),
            "regioes": sorted({r["regiao"] for r in municipios}),
            "quadrantes": [
                "Alta Eficiência",
                "Alto Investimento / Alto Retorno",
                "Alerta de Ineficiência",
                "Baixo Investimento / Baixo Retorno",
            ],
            "ipca_fatores_2025": ipca_fatores,
            "ipca_fonte": "IBGE/SIDRA Tabela 1737 (IPCA número-índice, média anual para R$ de 2025)",
        },
        "benchmarks": benchmarks,
        "municipios": municipios,
        "regioes": regioes,
        "evolucao": evolucao,
        "subfuncoes": subfuncoes,
    }

    for destino in (OUTPUT_PATH, WEB_OUTPUT_PATH):
        destino.parent.mkdir(parents=True, exist_ok=True)
        with destino.open("w", encoding="utf-8") as fp:
            json.dump(payload, fp, ensure_ascii=False, indent=2)

    print(
        f"JSON exportado em {OUTPUT_PATH} e {WEB_OUTPUT_PATH} "
        f"(municipios={len(municipios)}, regioes={len(regioes)}, evolucao={len(evolucao)})"
    )


if __name__ == "__main__":
    main()
