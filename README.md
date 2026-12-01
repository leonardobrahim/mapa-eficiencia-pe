# Mapa da Eficiência PE

Análise da eficiência dos gastos públicos em educação nos municípios de Pernambuco, cruzando despesas municipais por função (SICONFI), resultados do IDEB (INEP) e dados populacionais (IBGE).

Dashboard publicado: [PREENCHER COM LINK DO DASHBOARD]

## Pergunta Principal

Os municípios de Pernambuco que investem mais por habitante em educação entregam as melhores notas no IDEB?

## Principais Achados

- [PREENCHER COM ACHADOS REAIS]
- [PREENCHER COM ACHADOS REAIS]
- [PREENCHER COM ACHADOS REAIS]

## Capturas de Tela

[PREENCHER COM PRINTS REAIS DO DASHBOARD]

## Fontes de Dados

- **INEP:** Resultados do IDEB por município (Anos Iniciais e Anos Finais do Ensino Fundamental).
- **SICONFI / Tesouro Nacional:** Contas Anuais (Finbra) - Despesas por Função, Função 12 (Educação).
- **IBGE:** População municipal (Censo 2022 / Estimativas Populacionais).

## Problemas Encontrados nas Bases Públicas

- [PREENCHER COM ANOMALIAS REAIS ENCONTRADAS E TRATAMENTOS APLICADOS]

## Estrutura do Repositório

```
mapa-eficiencia-pe/
├── data/
│   ├── raw/                     # Bases oficiais brutas
│   └── processed/               # CSVs tratados e JSON consolidado
├── notebooks/
│   └── 01_eda_eficiencia.ipynb  # Análise exploratória
├── sql/
│   ├── 01_create_tables.sql     # DDL do banco de dados
│   ├── 02_views_analiticas.sql  # Views consolidadas por quadrante
│   └── 03_queries_negocio.sql   # Consultas analíticas
├── src/
│   ├── transform.py             # Limpeza, padronização e métricas
│   ├── load.py                  # Carga dos dados no MySQL
│   └── export_dashboard_data.py # Exportação das views para JSON
└── web/                         # Dashboard interativo em React
```

## Como Executar

1. Crie o ambiente virtual e instale as dependências:
   ```bash
   python -m venv .venv
   .venv\Scripts\pip install -r requirements.txt
   ```
2. Copie `.env.example` para `.env` e preencha as credenciais do MySQL.
3. Coloque os arquivos oficiais baixados em `data/raw/`.
4. Execute o pipeline de transformação, carga e exportação:
   ```bash
   .venv\Scripts\python src/transform.py
   .venv\Scripts\python src/load.py
   .venv\Scripts\python src/export_dashboard_data.py
   ```
