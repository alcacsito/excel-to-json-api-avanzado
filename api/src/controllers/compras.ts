import { Request, Response, NextFunction } from "express";
import boom from "@hapi/boom";
import XLSX from "xlsx";
import fs from "fs/promises";
import pool from "../utils/database";
import sendResponse from "../utils/sendResponse";
import { limpiarFecha, limpiarNumero, limpiarTexto } from "../utils/helpers";
import * as ComprasModel from "../models/compras";
import { Compra } from "../interfaces/compra";

export const verificarTabla = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<void> => {
	try {
		const existe = await ComprasModel.verificarTablaExiste();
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
		const tablaExiste = await ComprasModel.verificarTablaExiste();
		if (!tablaExiste) {
			return next(boom.notFound("La tabla 'LIBRO DE COMPRAS' no existe en la base de datos"));
		}

		// 2. Leer y procesar Excel
		const workbook = XLSX.readFile(req.file.path);
		const primeraHoja = workbook.SheetNames[0];
		const hoja = workbook.Sheets[primeraHoja];
		let datosCrudos = XLSX.utils.sheet_to_json(hoja, { range: 5, defval: null });

		// Filtrar filas que empiezan con una fecha válida (primera columna o columna 'FECHA')
		const datosFiltrados = datosCrudos.filter((fila: any) => {
			const candidatoFecha = fila['FECHA'] ?? fila['Fecha'] ?? Object.values(fila)[0];
			return limpiarFecha(candidatoFecha) !== null;
		});

		// 3. Limpiar datos
		const datosLimpios: Compra[] = datosFiltrados.map((fila: any) => {
			return {
				fecha: limpiarFecha(fila['FECHA']) ?? null,
				numero: limpiarTexto(fila['NUMERO'] || fila['#']) ?? null,
				rut: limpiarTexto(fila['R.U.T.'] || fila['RUT']) ?? null,
				nombre: limpiarTexto(fila['NOMBRE'] || fila['RAZON SOCIAL']) ?? null,
				exento: limpiarNumero(fila['EXENTO']) ?? 0,
				neto: limpiarNumero(fila['NETO']) ?? 0,
				iva: limpiarNumero(fila['IVA']) ?? 0,
				iva_no_rec: limpiarNumero(fila['"IVA NO REC"'] || fila['IVA NO REC'] || fila['IVA_NO_REC']) ?? 0,
				otros: limpiarNumero(fila['OTROS']) ?? 0,
				total: limpiarNumero(fila['TOTAL']) ?? 0,
			};
		});

		// 4. Iniciar transacción
		await client.query('BEGIN');

		const filasInsertadas: any[] = [];

		for (const dato of datosLimpios) {
			const resultado = await ComprasModel.insertarCompra(dato);
			if (resultado) {
				filasInsertadas.push(resultado);
			}
		}

		// 5. Verificación (primeros 20): fecha, numero, rut y total
		const limiteVerificacion = Math.min(20, filasInsertadas.length);
		let todoCorrecto = true;

		// Normalizar y comparar los campos clave: fecha (YYYY-MM-DD), numero (solo dígitos, sin ceros iniciales),
		// rut (solo dígitos), total (numérico, con tolerancia mínima)
		const normalizeDate = (v: any): string | null => {
			if (!v) return null;
			// Si ya es una fecha en formato YYYY-MM-DD
			if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
			// Si es ISO con tiempo
			if (typeof v === 'string' && v.includes('T')) return v.split('T')[0];
			// Si viene como Date
			if (v instanceof Date) return v.toISOString().split('T')[0];
			// Intentar limpiar (por si viene en formato DD/MM/YYYY o serial)
			const cleaned = limpiarFecha(v);
			return cleaned;
		};

		const normalizeDigits = (v: any): string | null => {
			if (!v && v !== 0) return null;
			const s = String(v);
			const digits = s.replace(/[^0-9]/g, '');
			// eliminar ceros a la izquierda
			const noLead = digits.replace(/^0+/, '');
			return noLead === '' ? '0' : noLead;
		};

		for (let i = 0; i < limiteVerificacion; i++) {
			const original = datosLimpios[i];
			const insertado = filasInsertadas[i];

			const fechaOriginal = normalizeDate(original.fecha);
			const fechaInsertada = normalizeDate(insertado.fecha);

			const numeroOriginal = normalizeDigits(original.numero);
			const numeroInsertado = normalizeDigits(insertado.numero);

			const rutOriginal = normalizeDigits(original.rut);
			const rutInsertado = normalizeDigits(insertado.rut);

			const totalOriginal = Number(original.total || 0);
			const totalInsertado = Number(insertado.total || 0);

			const totalMatch = Math.abs(totalOriginal - totalInsertado) < 1e-6;

			if (fechaOriginal !== fechaInsertada || numeroOriginal !== numeroInsertado || rutOriginal !== rutInsertado || !totalMatch) {
				console.error('Verificación fallida en compras, fila', i + 1, {
					original: { fecha: original.fecha, numero: original.numero, rut: original.rut, total: original.total },
					insertado: { fecha: insertado.fecha, numero: insertado.numero, rut: insertado.rut, total: insertado.total },
					normalized: { fechaOriginal, fechaInsertada, numeroOriginal, numeroInsertado, rutOriginal, rutInsertado, totalOriginal, totalInsertado }
				});
				todoCorrecto = false;
				break;
			}
		}

		if (todoCorrecto) {
			await client.query('COMMIT');
			try { await fs.unlink(req.file.path); } catch (err) { console.error('Error eliminando archivo temporal:', err); }
			const finalResult = await ComprasModel.obtenerTodos();
			sendResponse(req, res, { mensaje: 'Proceso completado exitosamente', total_procesado: filasInsertadas.length, datos: finalResult });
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

export default { verificarTabla, procesarExcel };

