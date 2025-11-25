export const _verificarTabla = `
  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE lower(table_name) = 'cliente'
    AND table_schema = 'public'
  );
`;

export const _obtenerTodos = `
  SELECT id, nombre, rut, empresa FROM cliente
  ORDER BY id ASC;
`;

export const _insertarCliente = `
  INSERT INTO cliente (nombre, rut, empresa)
  VALUES ($1, $2, $3) RETURNING *;
`;

export const _actualizarCliente = `
  UPDATE cliente SET nombre = $1, rut = $2, empresa = $3
  WHERE id = $4 RETURNING *;
`;
