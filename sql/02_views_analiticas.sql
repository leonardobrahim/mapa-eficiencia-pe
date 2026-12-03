USE mapa_eficiencia_pe;

CREATE OR REPLACE VIEW vw_eficiencia_educacao AS
WITH base AS (
    SELECT
        m.cod_ibge,
        m.nome_municipio,
        m.uf,
        m.regiao,
        m.populacao,
        d.ano,
        d.despesa_empenhada,
        d.despesa_liquidada,
        d.populacao_referencia,
        d.gasto_per_capita,
        i.etapa_ensino,
        i.nota_ideb,
        i.meta_ideb,
        i.variacao_ideb,
        CASE
            WHEN i.meta_ideb IS NULL THEN NULL
            WHEN i.nota_ideb >= i.meta_ideb THEN 1
            ELSE 0
        END AS atingiu_meta
    FROM fato_ideb i
    INNER JOIN fato_despesas d
        ON d.cod_ibge = i.cod_ibge
        AND d.ano = i.ano
    INNER JOIN dim_municipios m
        ON m.cod_ibge = i.cod_ibge
    WHERE i.nota_ideb IS NOT NULL
),
ordenado AS (
    SELECT
        ano,
        etapa_ensino,
        gasto_per_capita,
        nota_ideb,
        ROW_NUMBER() OVER (PARTITION BY ano, etapa_ensino ORDER BY gasto_per_capita) AS rn_gasto,
        ROW_NUMBER() OVER (PARTITION BY ano, etapa_ensino ORDER BY nota_ideb) AS rn_ideb,
        COUNT(*) OVER (PARTITION BY ano, etapa_ensino) AS total_grupo
    FROM base
),
medianas AS (
    SELECT
        ano,
        etapa_ensino,
        ROUND(AVG(CASE
            WHEN rn_gasto IN (FLOOR((total_grupo + 1) / 2), CEIL((total_grupo + 1) / 2))
            THEN gasto_per_capita
        END), 2) AS mediana_estadual_gasto,
        ROUND(AVG(CASE
            WHEN rn_ideb IN (FLOOR((total_grupo + 1) / 2), CEIL((total_grupo + 1) / 2))
            THEN nota_ideb
        END), 2) AS mediana_estadual_ideb
    FROM ordenado
    GROUP BY ano, etapa_ensino
),
enriquecido AS (
    SELECT
        b.*,
        ROUND(AVG(b.gasto_per_capita) OVER (PARTITION BY b.ano, b.etapa_ensino), 2) AS media_estadual_gasto,
        ROUND(AVG(b.nota_ideb) OVER (PARTITION BY b.ano, b.etapa_ensino), 2) AS media_estadual_ideb,
        med.mediana_estadual_gasto,
        med.mediana_estadual_ideb,
        RANK() OVER (
            PARTITION BY b.ano, b.etapa_ensino
            ORDER BY b.nota_ideb DESC, b.gasto_per_capita ASC
        ) AS ranking_ideb,
        RANK() OVER (
            PARTITION BY b.ano, b.etapa_ensino
            ORDER BY b.gasto_per_capita DESC
        ) AS ranking_gasto_per_capita,
        ROUND(PERCENT_RANK() OVER (
            PARTITION BY b.ano, b.etapa_ensino
            ORDER BY b.gasto_per_capita
        ), 4) AS percentil_gasto,
        ROUND(PERCENT_RANK() OVER (
            PARTITION BY b.ano, b.etapa_ensino
            ORDER BY b.nota_ideb
        ), 4) AS percentil_ideb,
        ROUND(b.nota_ideb / NULLIF(b.gasto_per_capita / 1000, 0), 3) AS indice_eficiencia_relativa
    FROM base b
    INNER JOIN medianas med
        ON med.ano = b.ano
        AND med.etapa_ensino = b.etapa_ensino
)
SELECT
    cod_ibge,
    nome_municipio,
    uf,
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
    CASE
        WHEN gasto_per_capita < media_estadual_gasto AND nota_ideb >= media_estadual_ideb
            THEN 'Alta Eficiência'
        WHEN gasto_per_capita >= media_estadual_gasto AND nota_ideb >= media_estadual_ideb
            THEN 'Alto Investimento / Alto Retorno'
        WHEN gasto_per_capita >= media_estadual_gasto AND nota_ideb < media_estadual_ideb
            THEN 'Alerta de Ineficiência'
        ELSE 'Baixo Investimento / Baixo Retorno'
    END AS quadrante
FROM enriquecido;


CREATE OR REPLACE VIEW vw_resumo_regioes AS
SELECT
    ano,
    etapa_ensino,
    regiao,
    COUNT(*) AS total_municipios,
    SUM(populacao_referencia) AS populacao_total,
    ROUND(SUM(despesa_liquidada), 2) AS investimento_total,
    ROUND(AVG(gasto_per_capita), 2) AS gasto_per_capita_medio,
    ROUND(SUM(despesa_liquidada) / NULLIF(SUM(populacao_referencia), 0), 2) AS gasto_per_capita_ponderado,
    ROUND(AVG(nota_ideb), 2) AS nota_ideb_media,
    ROUND(100.0 * SUM(atingiu_meta) / NULLIF(COUNT(meta_ideb), 0), 1) AS pct_atingiu_meta,
    SUM(CASE WHEN quadrante = 'Alta Eficiência' THEN 1 ELSE 0 END) AS qtd_alta_eficiencia,
    SUM(CASE WHEN quadrante = 'Alto Investimento / Alto Retorno' THEN 1 ELSE 0 END) AS qtd_alto_investimento_retorno,
    SUM(CASE WHEN quadrante = 'Alerta de Ineficiência' THEN 1 ELSE 0 END) AS qtd_alerta_ineficiencia,
    SUM(CASE WHEN quadrante = 'Baixo Investimento / Baixo Retorno' THEN 1 ELSE 0 END) AS qtd_baixo_investimento_retorno
FROM vw_eficiencia_educacao
GROUP BY ano, etapa_ensino, regiao;


CREATE OR REPLACE VIEW vw_evolucao_2019_2025 AS
SELECT
    v19.cod_ibge,
    v19.nome_municipio,
    v19.regiao,
    v19.populacao,
    v19.etapa_ensino,
    v19.ano AS ano_inicial,
    v25.ano AS ano_final,
    v19.gasto_per_capita AS gasto_per_capita_inicial,
    v25.gasto_per_capita AS gasto_per_capita_final,
    ROUND(
        100.0 * (v25.gasto_per_capita - v19.gasto_per_capita) / NULLIF(v19.gasto_per_capita, 0),
        1
    ) AS variacao_gasto_pct,
    v19.nota_ideb AS nota_ideb_inicial,
    v25.nota_ideb AS nota_ideb_final,
    ROUND(v25.nota_ideb - v19.nota_ideb, 2) AS variacao_nota,
    v19.quadrante AS quadrante_inicial,
    v25.quadrante AS quadrante_final
FROM vw_eficiencia_educacao v19
INNER JOIN vw_eficiencia_educacao v25
    ON v25.cod_ibge = v19.cod_ibge
    AND v25.etapa_ensino = v19.etapa_ensino
WHERE v19.ano = 2019
  AND v25.ano = 2025;
