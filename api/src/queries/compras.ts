export const _verificarTabla = `
  SELECT EXISTS (
    SELECT FROM information_schema.tables
    WHERE table_name = 'LIBRO DE COMPRAS'
    AND table_schema = 'public'
  );
`;

export const _obtenerTodos = `
  SELECT * FROM "LIBRO DE COMPRAS"
  ORDER BY fecha ASC, numero ASC;
`;

export const _insertarCompra = `
  INSERT INTO "LIBRO DE COMPRAS" (
    fecha, numero, rut, nombre, exento, neto, iva, iva_no_rec, otros, total
  ) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
  ) RETURNING *;
`;
