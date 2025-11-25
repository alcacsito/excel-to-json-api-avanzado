export const _verificarTabla = `
  SELECT EXISTS (
    SELECT FROM information_schema.tables
    WHERE table_name = 'LIBRO DE HONORARIOS'
    AND table_schema = 'public'
  );
`;

export const _obtenerTodos = `
  SELECT * FROM "LIBRO DE HONORARIOS"
  ORDER BY fecha ASC, numero ASC;
`;

export const _insertarHonorario = `
  INSERT INTO "LIBRO DE HONORARIOS" (
    rut, nombre, numero, unidad_negocio, fecha, monto, retencion, retencion_adicional, liquido, comentarios
  ) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
  ) RETURNING *;
`;
