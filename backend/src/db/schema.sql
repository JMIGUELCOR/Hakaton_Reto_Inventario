-- Schema SQLite: Captura de Inventario Guiada (spec 001)
-- Ver specs/001-captura-inventario-guiada/data-model.md

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS bodega (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL UNIQUE,
  nombre_original TEXT
);

CREATE TABLE IF NOT EXISTS producto (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bodega_id INTEGER NOT NULL REFERENCES bodega(id),
  nr_articulo TEXT,
  nombre TEXT NOT NULL,
  nombre_original TEXT,
  codigo_barras TEXT,
  identidad TEXT NOT NULL,
  frecuencia INTEGER NOT NULL DEFAULT 0,
  unidad_base TEXT NOT NULL,
  UNIQUE (bodega_id, identidad)
);

-- Cubre el WHERE y el ORDER BY de la lista paginada de productos
-- (bodega_id = ? ORDER BY frecuencia DESC, nombre ASC, id ASC). Sin las columnas de
-- orden en el índice, SQLite resuelve el ORDER BY con un B-tree temporal en
-- cada página; con ellas lee directamente en orden.
CREATE INDEX IF NOT EXISTS idx_producto_bodega_orden
  ON producto(bodega_id, frecuencia DESC, nombre ASC, id ASC);

-- El escaneo por código de barras siempre acota a una bodega; el índice
-- parcial excluye además los cientos de productos sin código (NULL), que
-- nunca se buscan por esta vía.
CREATE INDEX IF NOT EXISTS idx_producto_bodega_codigo
  ON producto(bodega_id, codigo_barras) WHERE codigo_barras IS NOT NULL;

CREATE TABLE IF NOT EXISTS unidad_por_producto (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  producto_id INTEGER NOT NULL REFERENCES producto(id),
  unidad TEXT NOT NULL,
  factor_a_base REAL NOT NULL DEFAULT 1,
  UNIQUE (producto_id, unidad)
);

CREATE TABLE IF NOT EXISTS historico_existencias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  producto_id INTEGER NOT NULL UNIQUE REFERENCES producto(id),
  valor_habitual REAL NOT NULL,
  muestras INTEGER NOT NULL,
  origen TEXT NOT NULL DEFAULT 'seed-xlsx'
);

CREATE TABLE IF NOT EXISTS operario (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  pin_hash TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS sesion_conteo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bodega_id INTEGER NOT NULL REFERENCES bodega(id),
  estado TEXT NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa', 'cerrada')),
  iniciada_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_sesion_bodega_activa ON sesion_conteo(bodega_id, estado);

-- Solo puede haber UNA sesión activa por bodega (FR-016/FR-017): la sesión es
-- compartida entre tablets, no una por dispositivo. El índice único parcial
-- impide crear una segunda sesión activa para la misma bodega en una carrera.
CREATE UNIQUE INDEX IF NOT EXISTS uidx_sesion_activa_por_bodega
  ON sesion_conteo(bodega_id) WHERE estado = 'activa';

CREATE TABLE IF NOT EXISTS registro_conteo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sesion_id INTEGER NOT NULL REFERENCES sesion_conteo(id),
  bodega_id INTEGER NOT NULL REFERENCES bodega(id),
  producto_id INTEGER NOT NULL REFERENCES producto(id),
  operario_id INTEGER NOT NULL REFERENCES operario(id),
  cantidad REAL NOT NULL,
  unidad TEXT NOT NULL,
  cantidad_base REAL NOT NULL,
  voz_valor REAL,
  voz_coincidio INTEGER,
  creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Un producto solo puede tener UN registro por sesión de conteo (FR-012): un
-- segundo conteo del mismo producto se resuelve con reemplazar/sumar sobre la
-- fila existente, nunca insertando otra. El índice único es la última línea de
-- defensa contra duplicados silenciosos entre tablets (SC-008).
CREATE UNIQUE INDEX IF NOT EXISTS uidx_registro_sesion_producto
  ON registro_conteo(sesion_id, producto_id);

-- Cubre el WHERE y el ORDER BY del export para el ERP
-- (bodega_id = ? ORDER BY creado_en, id). Sin él, el export recorre toda la tabla
-- de registros y ordena en un B-tree temporal.
CREATE INDEX IF NOT EXISTS idx_registro_bodega_creado
  ON registro_conteo(bodega_id, creado_en, id);

-- Cubre el estado de sesión activa en Socket.IO
CREATE INDEX IF NOT EXISTS idx_registro_sesion_creado
  ON registro_conteo(sesion_id, creado_en);

