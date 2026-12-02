CREATE DATABASE IF NOT EXISTS mapa_eficiencia_pe
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE mapa_eficiencia_pe;

CREATE TABLE IF NOT EXISTS dim_municipios (
    cod_ibge CHAR(7) NOT NULL,
    nome_municipio VARCHAR(120) NOT NULL,
    uf CHAR(2) NOT NULL,
    regiao VARCHAR(60) NOT NULL,
    populacao INT UNSIGNED NOT NULL,
    PRIMARY KEY (cod_ibge),
    INDEX idx_dim_municipios_regiao (regiao)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fato_despesas (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    cod_ibge CHAR(7) NOT NULL,
    ano SMALLINT UNSIGNED NOT NULL,
    despesa_empenhada DECIMAL(15, 2) NOT NULL,
    despesa_liquidada DECIMAL(15, 2) NOT NULL,
    populacao_referencia INT UNSIGNED NOT NULL,
    gasto_per_capita DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_fato_despesas_municipio_ano (cod_ibge, ano),
    INDEX idx_fato_despesas_ano (ano),
    CONSTRAINT fk_fato_despesas_municipio
        FOREIGN KEY (cod_ibge) REFERENCES dim_municipios (cod_ibge)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fato_ideb (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    cod_ibge CHAR(7) NOT NULL,
    ano SMALLINT UNSIGNED NOT NULL,
    etapa_ensino VARCHAR(20) NOT NULL,
    nota_ideb DECIMAL(4, 2) NULL,
    meta_ideb DECIMAL(4, 2) NULL,
    variacao_ideb DECIMAL(4, 2) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_fato_ideb_municipio_ano_etapa (cod_ibge, ano, etapa_ensino),
    INDEX idx_fato_ideb_ano (ano),
    INDEX idx_fato_ideb_etapa (etapa_ensino),
    INDEX idx_fato_ideb_ano_etapa (ano, etapa_ensino),
    CONSTRAINT fk_fato_ideb_municipio
        FOREIGN KEY (cod_ibge) REFERENCES dim_municipios (cod_ibge)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
