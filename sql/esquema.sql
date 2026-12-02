DROP TABLE IF EXISTS maquinaria, labor, labor_familia, cultivo, parametros, campanias, recintos, planes, plan_recintos, historial CASCADE;


-- Maquinarias
CREATE TABLE maquinaria(
    maquina TEXT PRIMARY KEY,
    propia BOOLEAN NOT NULL
);


-- Labores
CREATE TABLE labor(
    labor TEXT PRIMARY KEY,
    maquina TEXT NOT NULL REFERENCES maquinaria (maquina),
    litros_gasoil_ha REAL NOT NULL,
    desgaste_apero_eur_ha REAL NOT NULL,
    contrato_eur_ha REAL NOT NULL
);

-- Labores por familia de cultivo
CREATE TABLE labor_familia(
    familia TEXT NOT NULL,
    labor TEXT NOT NULL REFERENCES labor (labor),
    pasadas INTEGER NOT NULL,
    producto_eur_ha REAL NOT NULL,
    PRIMARY KEY (familia, labor)
);

-- Cultivos
CREATE TABLE cultivo(
    cultivo TEXT PRIMARY KEY,
    familia TEXT NOT NULL,
    rendimiento_toneladas_ha REAL NOT NULL,
    precio_tonelada REAL NOT NULL,
    seguro_eur_ha REAL NOT NULL,
    ayuda_asociada_PAC REAL NOT NULL,
    factor_bueno REAL NOT NULL,
    factor_malo REAL NOT NULL,
    dosis_kg_ha REAL NOT NULL,
    precio_semilla_kg REAL NOT NULL,
    stock_semilla_kg REAL NOT NULL,
    abono_kg_ha REAL NOT NULL,
    retorno_min_anios INTEGER NOT NULL
);

-- Parametros de la explotacion
CREATE TABLE parametros(
    Parametro TEXT PRIMARY KEY,
    valor REAL NOT NULL
);

-- Campañas anteriores
CREATE TABLE campanias(
    anio INTEGER PRIMARY KEY,
    estado TEXT NOT NULL CHECK (estado IN ('bueno', 'mediocre', 'malo'))
);


-- Recintos de las parcelas
CREATE TABLE recintos(
    id TEXT PRIMARY KEY,
    superficie_ha REAL NOT NULL,
    contorno geometry(Geometry, 4326)
);

-- Planes de cultivo
CREATE TABLE planes(
    id SERIAL PRIMARY KEY,
    fecha TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    aptitud REAL NOT NULL,
    margen_esperado REAL,
    riesgo REAL,
    violaciones INTEGER
);


-- Plan por recintos
CREATE TABLE plan_recintos(
    plan INTEGER NOT NULL REFERENCES planes (id) ON DELETE CASCADE,
    recinto TEXT NOT NULL REFERENCES recintos (id),
    anio INTEGER NOT NULL,
    cultivo TEXT NOT NULL REFERENCES cultivo (cultivo),
    PRIMARY KEY (plan, recinto, anio)
);

-- Historial de planes
CREATE TABLE historial(
    recinto TEXT NOT NULL REFERENCES recintos (id),
    anio INTEGER NOT NULL,
    cultivo TEXT NOT NULL REFERENCES cultivo (cultivo),
    PRIMARY KEY (recinto, anio)
);