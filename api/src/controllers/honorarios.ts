import { Request, Response, NextFunction } from "express";
import boom from "@hapi/boom";
import XLSX from "xlsx";
import fs from "fs/promises";
import pool from "../utils/database";
import sendResponse from "../utils/sendResponse";
import { limpiarFecha, limpiarNumero, limpiarTexto } from "../utils/helpers";
import * as HonorariosModel from "../models/honorarios";
import { Honorario } from "../interfaces/honorario";

function isLikelyRut(valor: any): boolean {
  const txt = limpiarTexto(valor);
  if (!txt) return false;
  // Quitar puntos y guión y comprobar que haya al menos 7 dígitos
  const soloDigitos = String(txt).replace(/[^0-9]/g, '');
  return soloDigitos.length >= 7;
}

export const verificarTabla = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const existe = await HonorariosModel.verificarTablaExiste();
    sendResponse(req, res, { existe });
  } catch (e: any) {
    return next(boom.badImplementation(e.message));
  }
};

export const procesarExcel = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  if (!req.file) {
    return next(boom.badRequest("No se envió ningún archivo"));
  }

  const client = await pool.connect();

  try {
    const tablaExiste = await HonorariosModel.verificarTablaExiste();
    if (!tablaExiste) {
      return next(boom.notFound("La tabla 'LIBRO DE HONORARIOS' no existe en la base de datos"));
    }

    const workbook = XLSX.readFile(req.file.path);
    const primeraHoja = workbook.SheetNames[0];
    const hoja = workbook.Sheets[primeraHoja];
    const datosCrudos = XLSX.utils.sheet_to_json(hoja, { range: 5, defval: null });

    // Filtrar solo filas cuyo primer campo sea un RUT válido
    const datosFiltrados = datosCrudos.filter((fila: any) => {
      const candidatoRut = fila['R.U.T.'] ?? fila['RUT'] ?? Object.values(fila)[0];
      return isLikelyRut(candidatoRut);
    });

    // Mapear a Honorario
    const datosLimpios: Honorario[] = datosFiltrados.map((fila: any) => ({
      rut: limpiarTexto(fila['R.U.T.'] || fila['RUT'] || Object.values(fila)[0]) ?? null,
      nombre: limpiarTexto(fila['NOMBRE']) ?? null,
      numero: limpiarNumero(fila['NUMERO'] || fila['#']) ?? 0,
      unidad_negocio: limpiarTexto(fila['UNIDAD NEGOCIO'] || fila['UNIDAD'] || fila['UNIDAD, NEGOCIO']) ?? null,
      fecha: limpiarFecha(fila['FECHA']) ?? null,
      monto: limpiarNumero(fila['MONTO']) ?? 0,
      retencion: limpiarNumero(fila['RETENCIÓN'] || fila['RETENCION']) ?? 0,
      retencion_adicional: limpiarNumero(fila['RETENCIÓN ADICIONAL'] || fila['RETENCION ADICIONAL']) ?? 0,
      liquido: limpiarNumero(fila['LÍQUIDO'] || fila['LIQUIDO']) ?? 0,
      comentarios: limpiarTexto(fila['COMENTARIOS']) ?? null,
    }));

    await client.query('BEGIN');

    const filasInsertadas: any[] = [];
    for (const dato of datosLimpios) {
      const resultado = await HonorariosModel.insertarHonorario(dato);
      if (resultado) filasInsertadas.push(resultado);
    }

    // Verificación básica: comparar rut y monto en primeros 20
    const limiteVerificacion = Math.min(20, filasInsertadas.length);
    let todoCorrecto = true;

    for (let i = 0; i < limiteVerificacion; i++) {
      const original = datosLimpios[i];
      const insertado = filasInsertadas[i];
      const rutOrig = original.rut ? String(original.rut).trim() : null;
      const rutIns = insertado.rut ? String(insertado.rut).trim() : null;
      const montoOrig = Number(original.monto);
      const montoIns = Number(insertado.monto);
      if (rutOrig !== rutIns || montoOrig !== montoIns) {
        todoCorrecto = false;
        break;
      }
    }

    if (todoCorrecto) {
      await client.query('COMMIT');
      try { await fs.unlink(req.file.path); } catch (err) { console.error('Error eliminando archivo temporal:', err); }
      const finalResult = await HonorariosModel.obtenerTodos();
      sendResponse(req, res, { mensaje: 'Proceso completado exitosamente', total_procesado: filasInsertadas.length, datos: finalResult });
    } else {
      await client.query('ROLLBACK');
      return next(boom.badImplementation('Error de verificación: Los datos no coinciden.'));
    }

  } catch (err: any) {
    await client.query('ROLLBACK');
    return next(boom.badImplementation('Error procesando datos: ' + err.message));
  } finally {
    client.release();
  }
};

export default { verificarTabla, procesarExcel };
