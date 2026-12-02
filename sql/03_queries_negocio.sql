USE mapa_eficiencia_pe;

-- 1. Ranking de eficiencia (2023): maiores notas do IDEB com gasto per capita abaixo da mediana estadual
WITH eficientes AS (
    SELECT
        etapa_ensino,
        nome_municipio,
        regiao,
        populacao_referencia,
        gasto_per_capita,
        mediana_estadual_gasto,
        nota_ideb,
        media_estadual_ideb,
        indice_eficiencia_relativa,
        RANK() OVER (
            PARTITION BY etapa_ensino
            ORDER BY nota_ideb DESC, gasto_per_capita ASC
        ) AS pos_eficiencia
    FROM vw_eficiencia_educacao
    WHERE ano = 2023
      AND gasto_per_capita < mediana_estadual_gasto
      AND nota_ideb >= media_estadual_ideb
)
SELECT
    etapa_ensino,
    pos_eficiencia,
    nome_municipio,
    regiao,
    populacao_referencia,
    gasto_per_capita,
    mediana_estadual_gasto,
    nota_ideb,
    indice_eficiencia_relativa
FROM eficientes
WHERE pos_eficiencia <= 10
ORDER BY etapa_ensino, pos_eficiencia;


-- 2. Alerta de ineficiencia (2023): municipios no quartil superior de gasto com nota abaixo da media estadual
WITH quartis AS (
    SELECT
        etapa_ensino,
        nome_municipio,
        regiao,
        populacao_referencia,
        gasto_per_capita,
        media_estadual_gasto,
        nota_ideb,
        media_estadual_ideb,
        NTILE(4) OVER (
            PARTITION BY etapa_ensino
            ORDER BY gasto_per_capita DESC
        ) AS quartil_gasto,
        ROUND(PERCENT_RANK() OVER (
            PARTITION BY etapa_ensino
            ORDER BY nota_ideb ASC
        ) * 100, 1) AS percentil_nota_pct
    FROM vw_eficiencia_educacao
    WHERE ano = 2023
),
alertas AS (
    SELECT
        *,
        RANK() OVER (
            PARTITION BY etapa_ensino
            ORDER BY gasto_per_capita DESC, nota_ideb ASC
        ) AS pos_alerta
    FROM quartis
    WHERE quartil_gasto = 1
      AND nota_ideb < media_estadual_ideb
)
SELECT
    etapa_ensino,
    pos_alerta,
    nome_municipio,
    regiao,
    populacao_referencia,
    gasto_per_capita,
    nota_ideb,
    media_estadual_ideb,
    percentil_nota_pct
FROM alertas
WHERE pos_alerta <= 10
ORDER BY etapa_ensino, pos_alerta;


-- 3. Evolucao 2019 a 2023: maiores avancos e maiores recuos no IDEB frente a variacao do gasto per capita
WITH ranqueado AS (
    SELECT
        etapa_ensino,
        nome_municipio,
        regiao,
        gasto_per_capita_2019,
        gasto_per_capita_2023,
        variacao_gasto_pct,
        nota_ideb_2019,
        nota_ideb_2023,
        variacao_nota_2019_2023,
        RANK() OVER (
            PARTITION BY etapa_ensino
            ORDER BY variacao_nota_2019_2023 DESC, variacao_gasto_pct ASC
        ) AS rk_maior_avanco,
        RANK() OVER (
            PARTITION BY etapa_ensino
            ORDER BY variacao_nota_2019_2023 ASC, variacao_gasto_pct DESC
        ) AS rk_maior_recuo
    FROM vw_evolucao_2019_2023
)
SELECT
    etapa_ensino,
    CASE
        WHEN rk_maior_avanco <= 5 THEN 'Maior avanco'
        ELSE 'Maior recuo'
    END AS destaque,
    nome_municipio,
    regiao,
    nota_ideb_2019,
    nota_ideb_2023,
    variacao_nota_2019_2023,
    gasto_per_capita_2019,
    gasto_per_capita_2023,
    variacao_gasto_pct
FROM ranqueado
WHERE rk_maior_avanco <= 5 OR rk_maior_recuo <= 5
ORDER BY etapa_ensino, variacao_nota_2019_2023 DESC;


-- 4. Comparativo entre as 5 mesorregioes de PE com desvio frente a media estadual
WITH regional AS (
    SELECT
        ano,
        etapa_ensino,
        regiao,
        total_municipios,
        gasto_per_capita_medio,
        nota_ideb_media,
        pct_atingiu_meta,
        qtd_alta_eficiencia,
        qtd_alerta_ineficiencia,
        ROUND(AVG(nota_ideb_media) OVER (PARTITION BY ano, etapa_ensino), 2) AS media_entre_regioes_ideb,
        ROUND(AVG(gasto_per_capita_medio) OVER (PARTITION BY ano, etapa_ensino), 2) AS media_entre_regioes_gasto
    FROM vw_resumo_regioes
)
SELECT
    ano,
    etapa_ensino,
    regiao,
    total_municipios,
    gasto_per_capita_medio,
    ROUND(gasto_per_capita_medio - media_entre_regioes_gasto, 2) AS desvio_gasto_regioes,
    nota_ideb_media,
    ROUND(nota_ideb_media - media_entre_regioes_ideb, 2) AS desvio_ideb_regioes,
    pct_atingiu_meta,
    qtd_alta_eficiencia,
    qtd_alerta_ineficiencia
FROM regional
ORDER BY ano, etapa_ensino, nota_ideb_media DESC;


-- 5. Desempenho por faixa populacional em 2023
WITH faixas AS (
    SELECT
        etapa_ensino,
        CASE
            WHEN populacao_referencia < 10000 THEN '1. Ate 10 mil'
            WHEN populacao_referencia < 25000 THEN '2. 10 mil a 25 mil'
            WHEN populacao_referencia < 50000 THEN '3. 25 mil a 50 mil'
            WHEN populacao_referencia < 100000 THEN '4. 50 mil a 100 mil'
            ELSE '5. Acima de 100 mil'
        END AS faixa_populacional,
        gasto_per_capita,
        nota_ideb,
        quadrante
    FROM vw_eficiencia_educacao
    WHERE ano = 2023
)
SELECT
    etapa_ensino,
    faixa_populacional,
    COUNT(*) AS total_municipios,
    ROUND(AVG(gasto_per_capita), 2) AS gasto_per_capita_medio,
    ROUND(AVG(nota_ideb), 2) AS nota_ideb_media,
    SUM(CASE WHEN quadrante = 'Alta Eficiência' THEN 1 ELSE 0 END) AS qtd_alta_eficiencia,
    SUM(CASE WHEN quadrante = 'Alerta de Ineficiência' THEN 1 ELSE 0 END) AS qtd_alerta_ineficiencia
FROM faixas
GROUP BY etapa_ensino, faixa_populacional
ORDER BY etapa_ensino, faixa_populacional;
