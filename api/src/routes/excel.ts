import { Router } from "express";
import dispatcher from "../controllers/dispatcher";
import { upload } from "../middlewares/multer";

const ExcelRouter = Router();

// Verificar tabla pasando ?libro=ventas o ?libro=remuneraciones
ExcelRouter.get("/check-table", dispatcher.verificarTabla);

// Procesar excel: enviar form-data con campo 'file' y campo 'libro' indicando el tipo
ExcelRouter.post("/procesar", upload.single('file'), dispatcher.procesarExcel);

// Procesamiento flexible: file + clientId + libro + startRow + mappings (JSON)
import flexible from "../controllers/uploadFlexible";
ExcelRouter.post("/procesar-flex", upload.single('file'), flexible.procesarFlexible);

export default ExcelRouter;