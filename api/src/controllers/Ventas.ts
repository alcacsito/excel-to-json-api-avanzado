import { Request, Response, NextFunction } from "express";
import boom from "@hapi/boom";
import XLSX from "xlsx";
import fs from "fs/promises";
import pool from "../utils/database";
import sendResponse from "../utils/sendResponse";
import { limpiarFecha, limpiarNumero, limpiarTexto } from "../utils/helpers";
import * as VentasModel from "../models/ventas";
import { Venta } from "../interfaces/venta";

export const verificarTabla = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const existe = await VentasModel.verificarTablaExiste();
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
    // 1. Verificar que la tabla existe
    const tablaExiste = await VentasModel.verificarTablaExiste();
    if (!tablaExiste) {
      return next(boom.notFound("La tabla 'LIBRO DE VENTAS' no existe en la base de datos"));
    }

    // 2. Leer y procesar Excel
    const workbook = XLSX.readFile(req.file.path);
    const primeraHoja = workbook.SheetNames[0];
    const hoja = workbook.Sheets[primeraHoja];
    // Leer filas crudas (defval: null para celdas vacías)
    let datosCrudos = XLSX.utils.sheet_to_json(hoja, { range: 5, defval: null });

    // Filtrar filas que no empiezan con una fecha válida.
    // Algunos Excel de ventas contienen saltos de línea o filas no relacionadas.
    const datosFiltrados = datosCrudos.filter((fila: any) => {
      // Intentar campos comunes para la fecha o tomar la primera columna
      const candidatoFecha = fila['FECHA'] ?? fila['Fecha'] ?? Object.values(fila)[0];
      return limpiarFecha(candidatoFecha) !== null;
    });


    // 3. Limpiar datos (sólo filas que empiezan con fecha)
    const datosLimpios: Venta[] = datosFiltrados.map((fila: any) => {
      return {
        fecha: limpiarFecha(fila['FECHA']) ?? null,
        numero: limpiarNumero(fila['NUMERO'] || fila['#']) ?? 0,
        rut: limpiarTexto(fila['RUT'] || fila['R.U.T.']) ?? null,
        nombre: limpiarTexto(fila['NOMBRE'] || fila['RAZON SOCIAL']) ?? null,
        exento: limpiarNumero(fila['EXENTO']) ?? 0,
        neto: limpiarNumero(fila['NETO']) ?? 0,
        iva: limpiarNumero(fila['IVA']) ?? 0,
        otros: limpiarNumero(fila['OTROS']) ?? 0,
        total: limpiarNumero(fila['TOTAL']) ?? 0,
      };
    });

    // 4. Iniciar transacción
    await client.query('BEGIN');

    const filasInsertadas: any[] = [];

    for (const dato of datosLimpios) {
      const resultado = await VentasModel.insertarVentas(dato);
      if (resultado) {
        filasInsertadas.push(resultado);
      }
    }

    // 5. Verificación (primeros 20)
    const limiteVerificacion = Math.min(20, filasInsertadas.length);
    let todoCorrecto = true;

    for (let i = 0; i < limiteVerificacion; i++) {
      const original = datosLimpios[i];
      const insertado = filasInsertadas[i];

      // Verificar los campos relevantes para ventas: fecha, numero, rut y total
      const fechaOriginal = original.fecha ? String(original.fecha).trim() : null;
      const fechaInsertada = insertado.fecha ? String(insertado.fecha).trim() : null;
      const numeroOriginal = Number(original.numero);
      const numeroInsertado = Number(insertado.numero);
      const rutOriginal = original.rut ? String(original.rut).trim() : null;
      const rutInsertado = insertado.rut ? String(insertado.rut).trim() : null;
      const totalOriginal = Number(original.total);
      const totalInsertado = Number(insertado.total);

      if (fechaOriginal !== fechaInsertada || numeroOriginal !== numeroInsertado || rutOriginal !== rutInsertado || totalOriginal !== totalInsertado) {
        todoCorrecto = false;
        break;
      }
    }

    if (todoCorrecto) {
      await client.query('COMMIT');
      
      // Eliminar archivo temporal
      try {
        await fs.unlink(req.file.path);
      } catch (err) {
        console.error('Error eliminando archivo temporal:', err);
      }

      // Obtener todos los datos
      const finalResult = await VentasModel.obtenerTodos();
      
      sendResponse(req, res, {
        mensaje: 'Proceso completado exitosamente',
        total_procesado: filasInsertadas.length,
        datos: finalResult
      });
    } else {
      await client.query('ROLLBACK');
      return next(boom.badImplementation("Error de verificación: Los datos no coinciden."));
    }

  } catch (err: any) {
    await client.query('ROLLBACK');
    return next(boom.badImplementation("Error procesando datos: " + err.message));
  } finally {
    client.release();
  }
};