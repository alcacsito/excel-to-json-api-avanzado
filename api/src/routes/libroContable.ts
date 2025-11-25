import { Router } from "express";
import libroController from "../controllers/libroContable";

const LibroRouter = Router();

LibroRouter.get("/", libroController.listarLibros);

export default LibroRouter;
