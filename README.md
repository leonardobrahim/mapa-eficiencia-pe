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

- **Fernando de Noronha (`2605459`) sem DCA municipal no SICONFI:** por ser um distrito estadual sem prefeitura própria, o ente não envia Declaração de Contas Anuais (DCA) municipal em nenhum dos ciclos analisados (2019, 2021, 2023 e 2025), permanecendo cadastrado em `dim_municipios` sem registros correspondentes na rede municipal.
- **Ingazeira (`2607109`) sem registro da Função 12 em 2021:** o município não apresentou linhas da Função 12 (Educação) na DCA-Anexo I-E do SICONFI para o exercício de 2021 (constando normalmente em 2019, 2023 e 2025), mantido de forma explícita como ausência sem imputação.
- **Ausência de estimativa populacional municipal do IBGE em 2023:** a tabela SIDRA 6579 (Estimativas da População) não foi publicada em 2022 e 2023 em razão da divulgação do Censo Demográfico 2022; adotou-se a população oficial do Censo 2022 (tabela SIDRA 4714) como denominador do gasto per capita para o ciclo de 2023, preservando as estimativas de 2019, 2021 e 2025 para seus respectivos ciclos.
- **Fim do ciclo de metas do IDEB em 2021:** conforme nota metodológica do INEP nas planilhas oficiais, o primeiro ciclo de projeções do IDEB foi encerrado em 2021, não havendo colunas `VL_PROJECAO_2023` nem `VL_PROJECAO_2025`; o campo `meta_ideb` é mantido como nulo em 2023 e 2025.
- **Estrutura das planilhas do INEP:** as planilhas oficiais possuem 9 linhas iniciais de cabeçalhos mesclados, notas de rodapé textuais ao final do arquivo e marcadores `'-'` para notas não divulgadas (tratados via `skiprows=9`, filtro `SG_UF == 'PE'` com `REDE == 'Municipal'` e conversão explícita para nulo).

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
│   ├── extract.py               # Extração das APIs oficiais (SICONFI e IBGE/SIDRA)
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
3. Coloque as planilhas oficiais do IDEB (INEP) em `data/raw/` e execute a extração das APIs públicas:
   ```bash
   .venv\Scripts\python src/extract.py
   ```
4. Execute o pipeline de transformação, carga e exportação:
   ```bash
   .venv\Scripts\python src/transform.py
   .venv\Scripts\python src/load.py
   .venv\Scripts\python src/export_dashboard_data.py
   ```
