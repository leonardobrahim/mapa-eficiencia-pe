from pathlib import Path

import numpy as np
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = BASE_DIR / "data" / "raw"
PROCESSED_DIR = BASE_DIR / "data" / "processed"

ANOS_ALVO = [2019, 2021, 2023, 2025]
VALORES_AUSENTES = {"", "-", "--", "ND", "N/D", "nan", "None"}

# O IBGE nao publicou estimativa populacional municipal em 2023;
# o Censo 2022 (tabela 4714) e a referencia oficial para esse ciclo.
MAPA_ANO_POPULACAO = {
    2019: 2019,
    2021: 2021,
    2023: 2022,
    2025: 2025,
}


def converter_numerico(serie: pd.Series) -> pd.Series:
    if pd.api.types.is_numeric_dtype(serie):
        return pd.to_numeric(serie, errors="coerce")

    limpa = serie.astype(str).str.strip()
    limpa = limpa.where(~limpa.isin(VALORES_AUSENTES), np.nan)
    tem_virgula = limpa.str.contains(",", na=False)
    limpa = limpa.where(
        ~tem_virgula,
        limpa.str.replace(".", "", regex=False).str.replace(",", ".", regex=False),
    )
    return pd.to_numeric(limpa, errors="coerce")


def preparar_populacao() -> pd.DataFrame:
    df = pd.read_csv(RAW_DIR / "ibge_populacao_pe.csv", dtype={"D1C": str})
    df = df.rename(columns={"D1C": "cod_ibge", "D3C": "ano_ibge", "V": "populacao"})
    df["cod_ibge"] = df["cod_ibge"].str.strip().str.zfill(7)
    df["ano_ibge"] = pd.to_numeric(df["ano_ibge"], errors="coerce").astype(int)
    df["populacao"] = converter_numerico(df["populacao"]).astype("Int64")
    return df[["cod_ibge", "ano_ibge", "populacao", "fonte_sidra"]]


def gerar_dim_municipios(df_pop: pd.DataFrame) -> pd.DataFrame:
    df = pd.read_csv(RAW_DIR / "ibge_municipios_pe.csv", dtype={"cod_ibge": str})
    df["cod_ibge"] = df["cod_ibge"].str.strip().str.zfill(7)
    df = df[df["uf"] == "PE"].copy()

    pop_censo = df_pop[df_pop["ano_ibge"] == 2022][["cod_ibge", "populacao"]]
    dim = df[["cod_ibge", "nome_municipio", "uf", "mesorregiao"]].rename(
        columns={"mesorregiao": "regiao"}
    )
    dim = dim.merge(pop_censo, on="cod_ibge", how="left")
    return dim.sort_values("cod_ibge").reset_index(drop=True)


def gerar_fato_despesas(df_pop: pd.DataFrame) -> pd.DataFrame:
    df = pd.read_csv(RAW_DIR / "siconfi_dca_educacao_pe.csv", dtype={"cod_ibge": str})
    df["cod_ibge"] = df["cod_ibge"].str.strip().str.zfill(7)
    df["exercicio"] = pd.to_numeric(df["exercicio"], errors="coerce").astype(int)
    df["valor"] = converter_numerico(df["valor"])

    # Filtra apenas o total agregado da Funcao 12 para evitar dupla contagem com subfuncoes.
    filtro = (
        (df["uf"] == "PE")
        & (df["exercicio"].isin(ANOS_ALVO))
        & (df["conta"].str.strip() == "12 - Educação")
        & (df["coluna"].isin(["Despesas Empenhadas", "Despesas Liquidadas"]))
    )
    df = df[filtro].copy()

    piv = (
        df.pivot_table(
            index=["cod_ibge", "exercicio"],
            columns="coluna",
            values="valor",
            aggfunc="first",
        )
        .reset_index()
        .rename(
            columns={
                "exercicio": "ano",
                "Despesas Empenhadas": "despesa_empenhada",
                "Despesas Liquidadas": "despesa_liquidada",
            }
        )
    )
    piv.columns.name = None

    piv["ano_ibge"] = piv["ano"].map(MAPA_ANO_POPULACAO)
    pop_ref = df_pop[["cod_ibge", "ano_ibge", "populacao"]].rename(
        columns={"populacao": "populacao_referencia"}
    )
    piv = piv.merge(pop_ref, on=["cod_ibge", "ano_ibge"], how="left")

    piv["despesa_empenhada"] = piv["despesa_empenhada"].round(2)
    piv["despesa_liquidada"] = piv["despesa_liquidada"].round(2)
    piv["gasto_per_capita"] = (piv["despesa_liquidada"] / piv["populacao_referencia"]).round(2)

    colunas = [
        "cod_ibge",
        "ano",
        "despesa_empenhada",
        "despesa_liquidada",
        "populacao_referencia",
        "gasto_per_capita",
    ]
    return piv[colunas].sort_values(["ano", "cod_ibge"]).reset_index(drop=True)


def ler_planilha_ideb(caminho: Path, etapa_ensino: str) -> pd.DataFrame:
    # As 9 primeiras linhas sao cabecalhos mesclados do INEP; os codigos de coluna ficam na linha 10.
    df = pd.read_excel(caminho, skiprows=9)

    # Filtrar SG_UF == "PE" elimina automaticamente as notas de rodape textuais do fim da planilha.
    # Filtra REDE == "Municipal" para alinhar a nota ao gasto da prefeitura municipal no SICONFI.
    df = df[(df["SG_UF"] == "PE") & (df["REDE"] == "Municipal")].copy()
    df["cod_ibge"] = pd.to_numeric(df["CO_MUNICIPIO"], errors="coerce").astype("Int64").astype(str).str.zfill(7)

    blocos = []
    for ano in ANOS_ALVO:
        col_nota = f"VL_OBSERVADO_{ano}"
        col_meta = f"VL_PROJECAO_{ano}"
        bloco = pd.DataFrame(
            {
                "cod_ibge": df["cod_ibge"],
                "ano": ano,
                "etapa_ensino": etapa_ensino,
                "nota_ideb": converter_numerico(df[col_nota]) if col_nota in df.columns else np.nan,
                # O 1o ciclo de metas do IDEB terminou em 2021; 2023 nao possui projecao oficial.
                "meta_ideb": converter_numerico(df[col_meta]) if col_meta in df.columns else np.nan,
            }
        )
        blocos.append(bloco)

    return pd.concat(blocos, ignore_index=True)


def gerar_fato_ideb() -> pd.DataFrame:
    ai = ler_planilha_ideb(
        RAW_DIR / "divulgacao_anos_iniciais_municipios_2025.xlsx",
        "Anos Iniciais",
    )
    af = ler_planilha_ideb(
        RAW_DIR / "divulgacao_anos_finais_municipios_2025.xlsx",
        "Anos Finais",
    )

    df = pd.concat([ai, af], ignore_index=True)
    df = df.sort_values(["cod_ibge", "etapa_ensino", "ano"]).reset_index(drop=True)
    df["variacao_ideb"] = (
        df.groupby(["cod_ibge", "etapa_ensino"])["nota_ideb"].diff().round(2)
    )
    df["nota_ideb"] = df["nota_ideb"].round(2)
    df["meta_ideb"] = df["meta_ideb"].round(2)

    return df.sort_values(["ano", "etapa_ensino", "cod_ibge"]).reset_index(drop=True)


def main() -> None:
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

    df_pop = preparar_populacao()
    dim_municipios = gerar_dim_municipios(df_pop)
    fato_despesas = gerar_fato_despesas(df_pop)
    fato_ideb = gerar_fato_ideb()

    codigos_validos = set(dim_municipios["cod_ibge"])
    orfaos_desp = set(fato_despesas["cod_ibge"]) - codigos_validos
    orfaos_ideb = set(fato_ideb["cod_ibge"]) - codigos_validos
    if orfaos_desp or orfaos_ideb:
        raise ValueError(
            f"Codigos IBGE fora de dim_municipios: despesas={orfaos_desp}, ideb={orfaos_ideb}"
        )

    dim_municipios.to_csv(PROCESSED_DIR / "dim_municipios.csv", index=False, encoding="utf-8")
    fato_despesas.to_csv(PROCESSED_DIR / "fato_despesas.csv", index=False, encoding="utf-8")
    fato_ideb.to_csv(PROCESSED_DIR / "fato_ideb.csv", index=False, encoding="utf-8")

    print(f"dim_municipios.csv: {len(dim_municipios)} registros")
    print(f"fato_despesas.csv: {len(fato_despesas)} registros")
    print(f"fato_ideb.csv: {len(fato_ideb)} registros")


if __name__ == "__main__":
    main()
