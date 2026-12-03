from pathlib import Path
import time

import pandas as pd
import requests

RAW_DIR = Path(__file__).resolve().parent.parent / "data" / "raw"
UF_PERNAMBUCO = 26
ANOS_ALVO = [2019, 2021, 2023, 2025]

IBGE_MUNICIPIOS_URL = (
    f"https://servicodados.ibge.gov.br/api/v1/localidades/estados/{UF_PERNAMBUCO}/municipios"
)
# O IBGE nao publicou estimativa populacional municipal para 2023; o Censo 2022 (tabela 4714)
# e a base oficial mais proxima disponivel para esse ciclo.
SIDRA_ESTIMATIVA_URL = (
    f"https://apisidra.ibge.gov.br/values/t/6579/n6/in%20n3%20{UF_PERNAMBUCO}/v/9324/p/2019,2021,2025"
)
SIDRA_CENSO_2022_URL = (
    f"https://apisidra.ibge.gov.br/values/t/4714/n6/in%20n3%20{UF_PERNAMBUCO}/v/93/p/2022"
)
SIDRA_IPCA_URL = (
    "https://apisidra.ibge.gov.br/values/t/1737/n1/all/v/2266/"
    "p/201901-201912,202101-202112,202301-202312,202501-202512"
)
SICONFI_DCA_URL = "https://apidatalake.tesouro.gov.br/ords/siconfi/tt/dca"


def requisitar_json(session: requests.Session, url: str, params: dict | None = None) -> dict | list:
    for tentativa in range(1, 6):
        try:
            resp = session.get(url, params=params, timeout=30)
            if resp.status_code == 429 or resp.status_code >= 500:
                espera = min(2 ** tentativa, 30)
                time.sleep(espera)
                continue
            resp.raise_for_status()
            return resp.json()
        except requests.RequestException:
            if tentativa == 5:
                raise
            time.sleep(2 ** tentativa)
    raise RuntimeError(f"Falha ao consultar {url} apos multiplas tentativas.")


def extrair_municipios_ibge(session: requests.Session) -> pd.DataFrame:
    dados = requisitar_json(session, IBGE_MUNICIPIOS_URL)
    registros = []
    for item in dados:
        microrregiao = item.get("microrregiao") or {}
        mesorregiao = microrregiao.get("mesorregiao") or {}
        regiao_imediata = item.get("regiao-imediata") or {}
        regiao_intermediaria = regiao_imediata.get("regiao-intermediaria") or {}
        registros.append(
            {
                "cod_ibge": str(item["id"]),
                "nome_municipio": item["nome"],
                "uf": "PE",
                "microrregiao": microrregiao.get("nome"),
                "mesorregiao": mesorregiao.get("nome"),
                "regiao_imediata": regiao_imediata.get("nome"),
                "regiao_intermediaria": regiao_intermediaria.get("nome"),
            }
        )
    df = pd.DataFrame(registros).sort_values("cod_ibge").reset_index(drop=True)
    destino = RAW_DIR / "ibge_municipios_pe.csv"
    df.to_csv(destino, index=False, encoding="utf-8")
    print(f"IBGE municipios salvo em {destino} ({len(df)} registros)")
    return df


def extrair_populacao_sidra(session: requests.Session) -> pd.DataFrame:
    # A primeira linha retornada pela API SIDRA contem os nomes descritivos das colunas.
    estimativas = requisitar_json(session, SIDRA_ESTIMATIVA_URL)
    df_est = pd.DataFrame(estimativas[1:])
    df_est["fonte_sidra"] = "tabela_6579_estimativa"

    censo = requisitar_json(session, SIDRA_CENSO_2022_URL)
    df_censo = pd.DataFrame(censo[1:])
    df_censo["fonte_sidra"] = "tabela_4714_censo_2022"

    df = pd.concat([df_est, df_censo], ignore_index=True)
    destino = RAW_DIR / "ibge_populacao_pe.csv"
    df.to_csv(destino, index=False, encoding="utf-8")
    print(f"IBGE/SIDRA populacao salvo em {destino} ({len(df)} registros)")
    return df


def extrair_siconfi_dca_educacao(session: requests.Session, codigos_ibge: list[str]) -> pd.DataFrame:
    destino = RAW_DIR / "siconfi_dca_educacao_pe.csv"
    df_existente = pd.DataFrame()
    anos_existentes: set[int] = set()

    if destino.exists():
        df_existente = pd.read_csv(destino, dtype={"cod_ibge": str})
        if "exercicio" in df_existente.columns:
            anos_existentes = set(pd.to_numeric(df_existente["exercicio"], errors="coerce").dropna().astype(int))

    anos_pendentes = [ano for ano in ANOS_ALVO if ano not in anos_existentes]
    if not anos_pendentes:
        print(f"SICONFI DCA Educacao ja contem todos os anos alvo ({ANOS_ALVO}) em {destino}")
        return df_existente

    registros = []
    sem_dados = []

    for ano in anos_pendentes:
        print(f"Iniciando extracao SICONFI DCA-Anexo I-E (Funcao 12) para {ano}...")
        for idx, cod_ibge in enumerate(codigos_ibge, start=1):
            offset = 0
            encontrou_ente = False
            while True:
                params = {
                    "an_exercicio": ano,
                    "no_anexo": "DCA-Anexo I-E",
                    "id_ente": cod_ibge,
                }
                if offset > 0:
                    params["offset"] = offset

                payload = requisitar_json(session, SICONFI_DCA_URL, params=params)
                itens = payload.get("items", [])

                for item in itens:
                    conta = str(item.get("conta") or "").strip()
                    if conta.startswith("12 -") or conta.startswith("12."):
                        registros.append(item)
                        encontrou_ente = True

                if not payload.get("hasMore"):
                    break
                offset += payload.get("limit", len(itens) or 500)

            if not encontrou_ente:
                sem_dados.append((ano, cod_ibge))

            if idx % 30 == 0 or idx == len(codigos_ibge):
                print(
                    f"  Ano {ano}: {idx}/{len(codigos_ibge)} municipios consultados "
                    f"({len(registros)} linhas novas acumuladas)"
                )

            # A API do SICONFI aplica limite de taxa; pausa curta evita bloqueio HTTP 429.
            time.sleep(0.35)

    df_novo = pd.DataFrame(registros)
    df = pd.concat([df_existente, df_novo], ignore_index=True) if not df_existente.empty else df_novo
    df.to_csv(destino, index=False, encoding="utf-8")
    print(f"SICONFI DCA Educacao salvo em {destino} ({len(df)} registros totais)")
    if sem_dados:
        print(f"Entes sem registros de Funcao 12 no SICONFI ({len(sem_dados)} ocorrencias): {sem_dados}")
    return df


def extrair_ipca_sidra(session: requests.Session) -> pd.DataFrame:
    # Tabela 1737 (variavel 2266): numero-indice mensal oficial do IPCA para deflacionamento.
    dados = requisitar_json(session, SIDRA_IPCA_URL)
    df = pd.DataFrame(dados[1:])
    destino = RAW_DIR / "ibge_ipca_mensal.csv"
    df.to_csv(destino, index=False, encoding="utf-8")
    print(f"IBGE/SIDRA IPCA salvo em {destino} ({len(df)} registros)")
    return df


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    with requests.Session() as session:
        session.headers.update({"User-Agent": "mapa-eficiencia-pe/1.0"})
        df_municipios = extrair_municipios_ibge(session)
        extrair_populacao_sidra(session)
        extrair_ipca_sidra(session)
        extrair_siconfi_dca_educacao(session, df_municipios["cod_ibge"].tolist())


if __name__ == "__main__":
    main()
