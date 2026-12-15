-- Base aparte (tres-visitas): así la medición nunca toca la base de pedidos.
-- Sólo totales por día. No se guarda IP, cookie ni nada que identifique a nadie.
CREATE TABLE IF NOT EXISTS conteo (
  dia    TEXT NOT NULL,   -- AAAA-MM-DD, hora de Argentina
  tipo   TEXT NOT NULL,   -- vista | visita | reserva | whatsapp | curso
  pagina TEXT NOT NULL,
  origen TEXT NOT NULL,
  pais   TEXT NOT NULL,   -- AR | otro
  n      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (dia, tipo, pagina, origen, pais)
) WITHOUT ROWID;
