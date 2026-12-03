# Mapa da Eficiência PE

Análise da eficiência dos gastos públicos em educação nos municípios de Pernambuco, cruzando despesas municipais por função (SICONFI), resultados do IDEB (INEP) e dados populacionais (IBGE).

Dashboard publicado: https://mapa-eficiencia-pe.vercel.app/

## Pergunta Principal

Os municípios de Pernambuco que investem mais por habitante em educação entregam as melhores notas no IDEB?

## Principais Achados

- **Gastar mais por habitante não garante nota maior:** em todos os ciclos analisados (`2019`, `2021`, `2023` e `2025`), a correlação entre gasto liquidado per capita em Educação e nota do IDEB na rede municipal foi positiva fraca. Em `2025`, observou-se `Pearson r = 0,2826` (`Spearman = 0,2813`) nos Anos Iniciais (`n = 184`) e `Pearson r = 0,2194` (`Spearman = 0,2018`) nos Anos Finais (`n = 179`).
- **Referências em Alta Eficiência (2025):** gastando abaixo da mediana estadual (R$ 1.771,33/hab. em Anos Iniciais e R$ 1.769,55/hab. em Anos Finais), **Barra de Guabiraba** (R$ 1.503,74/hab. | IDEB `7,9` em Anos Iniciais e `7,0` em Anos Finais) e **Carnaubeira da Penha** (R$ 1.448,84/hab. | IDEB `7,8` e `6,7`) lideraram nas duas etapas, seguidas por **Ribeirão** (R$ 1.355,51/hab. | IDEB `7,2` e `6,0`).
- **Sinais de ineficiência (2025):** **Ipojuca** registrou o maior gasto por habitante do estado (R$ 4.514,43/hab., mais que o dobro da mediana estadual), mas ficou abaixo da média estadual em ambas as etapas (IDEB `5,3` ante média `5,88` nos Anos Iniciais; `4,2` ante média `4,87` nos Anos Finais). **Xexéu** seguiu padrão semelhante (R$ 3.465,03/hab. | IDEB `5,6` nos Anos Iniciais e `3,8` nos Anos Finais).
- **Evolução 2019 a 2025 e contraste regional:** a média estadual avançou de `5,14` para `5,88` nos Anos Iniciais e de `4,45` para `4,87` nos Anos Finais, com saltos como **Carnaubeira da Penha** (`+3,20` pts nos Anos Iniciais: `4,6` para `7,8`) e **Casinhas** (`+2,90` pts nos Anos Finais: `4,2` para `7,1`). Na outra ponta, municípios como **Machados** (`+305,7%` de gasto per capita e queda de `-1,10` pt nos Anos Iniciais: `7,1` para `6,0`) indicam que expansão orçamentária isolada não evita recuo na nota. Regionalmente, **São Francisco Pernambucano** (`6,17` nos Anos Iniciais) e **Sertão Pernambucano** (`5,04` nos Anos Finais) lideram as médias de 2025, enquanto **Mata Pernambucana** e **Metropolitana de Recife** apresentam as menores médias.

## Capturas de Tela

### Visão geral e matriz de eficiência (2025)
![Visão geral e matriz de eficiência em 2025](docs/images/01_visao_geral_dispersao.jpg)

### Busca e destaque de município no gráfico
![Busca e destaque de município na matriz de eficiência](docs/images/02_busca_municipio.png)

### Comparativo entre mesorregiões e evolução 2019 a 2025

**Maiores avanços de nota:**
![Comparativo regional e maiores avanços 2019 a 2025](docs/images/03a_regional_evolucao_avancos.jpg)

**Maiores recuos apesar do aumento de gasto:**
![Comparativo regional e maiores recuos 2019 a 2025](docs/images/03b_regional_evolucao_recuos.png)

### Tabela comparativa filtrada por quadrante
![Tabela comparativa filtrada por Alta Eficiência](docs/images/04_tabela_municipios.jpg)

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
