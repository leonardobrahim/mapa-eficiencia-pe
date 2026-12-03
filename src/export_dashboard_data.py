from decimal import Decimal
import json
import math
import os
from pathlib import Path
from urllib.parse import quote_plus

from dotenv import load_dotenv
from sqlalchemy import create_engine, text

BASE_DIR = Path(__file__).resolve().parent.parent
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
        },
        "benchmarks": benchmarks,
        "municipios": municipios,
        "regioes": regioes,
        "evolucao": evolucao,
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
