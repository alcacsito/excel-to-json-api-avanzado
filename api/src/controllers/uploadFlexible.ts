import { Request, Response, NextFunction } from "express";
import boom from "@hapi/boom";
import XLSX from "xlsx";
import fs from "fs/promises";
import pool from "../utils/database";
import { limpiarFecha, limpiarNumero, limpiarTexto } from "../utils/helpers";
import sendResponse from "../utils/sendResponse";

// Ayudante: detecta la tabla según la palabra clave del libro. Acepta string o array como entrada.
async function detectTableByLibro(libroInput: any): Promise<string | null> {
  let libroStr = '';
  if (Array.isArray(libroInput)) libroStr = String(libroInput[0] || '');
  else libroStr = String(libroInput || '');
  libroStr = libroStr.toLowerCase().trim();
  if (!libroStr) return null;

  // 1) Intenta una búsqueda difusa en table_name (no sensible a mayúsculas)
  const q = `SELECT table_name FROM information_schema.tables WHERE lower(table_name) LIKE $1 AND table_schema = 'public' LIMIT 1;`;
  const res = await pool.query(q, ['%' + libroStr + '%']);
  if (res && res.rows && res.rows[0] && res.rows[0].table_name) return res.rows[0].table_name;

  // 2) Mapeo de respaldo para identificadores comunes de libro -> nombres de tabla exactos usados por la app
  const fallbackMap: Record<string, string> = {
    remuneraciones: 'LIBRO DE REMUNERACIONES',
    ventas: 'LIBRO DE VENTAS',
    honorarios: 'LIBRO DE HONORARIOS',
    compras: 'LIBRO DE COMPRAS'
  };

  // clave directa
  if (fallbackMap[libroStr]) {
    const tbl = fallbackMap[libroStr];
    const q2 = `SELECT table_name FROM information_schema.tables WHERE lower(table_name)=lower($1) AND table_schema='public' LIMIT 1;`;
    const r2 = await pool.query(q2, [tbl]);
    if (r2 && r2.rows && r2.rows[0] && r2.rows[0].table_name) return r2.rows[0].table_name;
  }

  // clave contenida (ej: 'libro remuneraciones')
  for (const key of Object.keys(fallbackMap)) {
    if (libroStr.includes(key)) {
      const tbl = fallbackMap[key];
      const q3 = `SELECT table_name FROM information_schema.tables WHERE lower(table_name)=lower($1) AND table_schema='public' LIMIT 1;`;
      const r3 = await pool.query(q3, [tbl]);
      if (r3 && r3.rows && r3.rows[0] && r3.rows[0].table_name) return r3.rows[0].table_name;
    }
  }

  return null;
}

// Asegura que la columna exista, si no la agrega como texto
async function ensureColumn(tableName: string, columnName: string) {
  const q = `SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND lower(table_name)=lower($1) AND lower(column_name)=lower($2) LIMIT 1;`;
  const res = await pool.query(q, [tableName, columnName]);
  if (res && typeof res.rowCount === 'number' && res.rowCount > 0) return;

  // Agrega la columna como texto (entre comillas para preservar mayúsculas si es necesario)
  const alter = `ALTER TABLE "${tableName}" ADD COLUMN "${columnName}" text;`;
  await pool.query(alter);
}

export const procesarFlexible = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.file) {
    return next(boom.badRequest('No se envió ningún archivo'));
  }

  const clientId = req.body.clientId ? Number(req.body.clientId) : null;
  const libro = String(req.body.libro || '').toLowerCase();
  const startRow = req.body.startRow ? Number(req.body.startRow) : 5; // default skip 5

  let mappings: Array<{ excelIndex: number; dbField: string; type?: string }> = [];
  try {
    if (req.body.mappings) {
      mappings = typeof req.body.mappings === 'string' ? JSON.parse(req.body.mappings) : req.body.mappings;
    }
  } catch (err: any) {
    return next(boom.badRequest('Mappings inválidos: ' + err.message));
  }

  const client = await pool.connect();
  try {
    // Detecta la tabla destino según el libro
    const tableName = await detectTableByLibro(libro || '');
    if (!tableName) return next(boom.notFound('Tabla para libro no encontrada'));

    // Lee las filas del archivo en crudo
    const workbook = XLSX.readFile(req.file.path);
    const primeraHoja = workbook.SheetNames[0];
    const hoja = workbook.Sheets[primeraHoja];
    const rows: any[][] = XLSX.utils.sheet_to_json(hoja, { header: 1, defval: null });

    const dataRows = rows.slice(startRow);

    // Asegura que exista la columna cliente_id
    await ensureColumn(tableName, 'cliente_id');

    // Asegura que existan las columnas mapeadas
    for (const m of mappings) {
      if (!m.dbField) continue;
      await ensureColumn(tableName, m.dbField);
    }

    // Obtiene los tipos de columna de la tabla para realizar conversiones básicas
    const colInfoQ = `SELECT column_name, data_type FROM information_schema.columns WHERE lower(table_name)=lower($1) AND table_schema='public';`;
    const colInfoRes = await pool.query(colInfoQ, [tableName]);
    const colTypeMap: Record<string, string> = {};
    if (colInfoRes && colInfoRes.rows) {
      for (const row of colInfoRes.rows) {
        colTypeMap[String(row.column_name).toLowerCase()] = String(row.data_type).toLowerCase();
      }
    }

    await client.query('BEGIN');
    const inserted: any[] = [];
    let skipped = 0;
    let failed = 0;

    for (const r of dataRows) {
      // Validación: el campo primario DEBE tener contenido Y ser del tipo esperado
      let rowIsValid = false;
      
      if (mappings && mappings.length > 0) {
        const primary = mappings[0];
        const primaryRaw = (r && r.length > primary.excelIndex) ? r[primary.excelIndex] : null;
        
        // Verificar que campo primario no esté vacío/null
        if (primaryRaw !== null && primaryRaw !== undefined) {
          const strVal = String(primaryRaw).trim();
          
          // Rechazar si está vacío
          if (strVal.length === 0) {
            rowIsValid = false;
          } else {
            // Validar según el tipo esperado del mapping
            const expectedType = primary.type || 'text'; // default a text
            
            if (expectedType === 'date') {
              // Debe ser una fecha válida
              const parsed = limpiarFecha(primaryRaw);
              rowIsValid = parsed !== null;
            } else if (expectedType === 'integer') {
              // Debe ser un número entero
              const num = limpiarNumero(primaryRaw);
              rowIsValid = typeof num === 'number' && num > 0;
            } else if (expectedType === 'numeric') {
              // Debe ser un número
              const s = strVal.replace(/[^0-9.,-]/g, '').replace(/,/g, '.');
              const f = parseFloat(s);
              rowIsValid = !isNaN(f) && f > 0;
            } else {
              // text: debe tener al menos letra, número o carácter útil
              rowIsValid = /[0-9A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(strVal);
            }
          }
        }
      }

      if (!rowIsValid) {
        skipped++;
        continue;
      }

      // Construye el objeto a insertar
      const cols: string[] = [];
      const vals: any[] = [];

      for (const m of mappings) {
        const raw = (r && r.length > m.excelIndex) ? r[m.excelIndex] : null;
        const field = m.dbField;
        const colType = colTypeMap[String(field).toLowerCase()];
        const expectedType = m.type; // from mapping if provided
        let val: any = raw;

        if (val === null || val === undefined || String(val).trim() === '') {
          val = null;
        } else if (expectedType === 'integer' || (colType && colType.includes('int'))) {
          // Extract integer
          const n = limpiarNumero(val);
          val = typeof n === 'number' ? n : null;
        } else if (expectedType === 'numeric' || colType === 'numeric' || colType === 'double precision' || colType === 'real') {
          // Extract numeric
          const s = String(val).replace(/[^0-9.,-]/g, '').replace(/,/g, '.');
          const f = parseFloat(s);
          val = isNaN(f) ? null : f;
        } else if (expectedType === 'date' || colType === 'date') {
          // Try to parse date
          const cleaned = limpiarFecha(val);
          val = cleaned; // cleaned is YYYY-MM-DD or null
        } else {
          // Default: text
          val = limpiarTexto(val);
        }

        cols.push(`"${field}"`);
        vals.push(val);
      }

      // Agrega cliente_id (convertido a entero)
      cols.push('"cliente_id"');
      vals.push(clientId ? Number(clientId) : null);

      // Salta filas vacías (todas las columnas nulas)
      const allNull = vals.every(v => v === null || v === undefined || v === '');
      if (allNull) {
        skipped++;
        continue;
      }

      // Construye los placeholders de parámetros
      const placeholders = vals.map((_, i) => `$${i + 1}`).join(',');
      const sql = `INSERT INTO "${tableName}" (${cols.join(',')}) VALUES (${placeholders}) RETURNING *;`;

      try {
        const res = await client.query(sql, vals);
        if (res && res.rows && res.rows[0]) inserted.push(res.rows[0]);
      } catch (rowErr: any) {
        // Loguea el error de la fila y continúa con la siguiente sin abortar todo
        failed++;
        console.error('Error inserting row (skipped):', rowErr.message || rowErr, { row: vals.slice() });
        continue;
      }
    }

    await client.query('COMMIT');

    // Elimina el archivo subido
    try { await fs.unlink(req.file.path); } catch (e) { /* ignorar */ }

    sendResponse(req, res, { mensaje: 'Proceso flexible completado', total_procesado: inserted.length, datos: inserted });
  } catch (err: any) {
    await client.query('ROLLBACK');
    return next(boom.badImplementation('Error procesando flexible: ' + err.message));
  } finally {
    client.release();
  }
};

export default { procesarFlexible };
