export const _verificarTabla = `
  SELECT EXISTS (
    SELECT FROM information_schema.tables
    WHERE table_name = 'LIBRO DE VENTAS'
    AND table_schema = 'public'
  );
`;

export const _obtenerTodos = `
  SELECT * FROM "LIBRO DE VENTAS" 
  ORDER BY fecha ASC, numero ASC;
`;

export const _insertarVentas = `
  INSERT INTO "LIBRO DE VENTAS" (
    fecha, numero, rut, nombre, exento, neto, iva,
    otros, total
  ) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9
  ) RETURNING *;
`;