import os
from pathlib import Path
from urllib.parse import quote_plus

import pandas as pd
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

BASE_DIR = Path(__file__).resolve().parent.parent
PROCESSED_DIR = BASE_DIR / "data" / "processed"


def criar_engine():
    load_dotenv(BASE_DIR / ".env")
    user = quote_plus(os.getenv("DB_USER", ""))
    password = quote_plus(os.getenv("DB_PASSWORD", ""))
    host = os.getenv("DB_HOST", "127.0.0.1")
    port = os.getenv("DB_PORT", "3306")
    database = os.getenv("DB_NAME", "mapa_eficiencia_pe")
    url = f"mysql+pymysql://{user}:{password}@{host}:{port}/{database}?charset=utf8mb4"
    return create_engine(url)


def carregar_csv(nome_arquivo: str) -> pd.DataFrame:
    return pd.read_csv(PROCESSED_DIR / nome_arquivo, dtype={"cod_ibge": str})


def main() -> None:
    df_municipios = carregar_csv("dim_municipios.csv")
    df_despesas = carregar_csv("fato_despesas.csv")
    df_ideb = carregar_csv("fato_ideb.csv")

    engine = criar_engine()

    # Limpa tabelas fato antes da dimensao para respeitar as chaves estrangeiras em recargas.
    with engine.begin() as conn:
        conn.execute(text("DELETE FROM fato_ideb"))
        conn.execute(text("DELETE FROM fato_despesas"))
        conn.execute(text("DELETE FROM dim_municipios"))

        df_municipios.to_sql("dim_municipios", conn, if_exists="append", index=False)
        df_despesas.to_sql("fato_despesas", conn, if_exists="append", index=False)
        df_ideb.to_sql("fato_ideb", conn, if_exists="append", index=False)

    esperado = {
        "dim_municipios": len(df_municipios),
        "fato_despesas": len(df_despesas),
        "fato_ideb": len(df_ideb),
    }

    with engine.connect() as conn:
        for tabela, qtd_csv in esperado.items():
            qtd_banco = conn.execute(text(f"SELECT COUNT(*) FROM {tabela}")).scalar_one()
            print(f"{tabela}: CSV={qtd_csv} | MySQL={qtd_banco}")
            if qtd_banco != qtd_csv:
                raise RuntimeError(
                    f"Divergencia de contagem em {tabela}: CSV={qtd_csv}, MySQL={qtd_banco}"
                )

    print("Carga e validacao concluidas sem divergencias.")


if __name__ == "__main__":
    main()
