import { createLogger, format, transports } from "winston";
import config from "./config";
import path from "path";
import fs from "fs";

// Crear directorio de logs si no existe
const logsDir = path.join(__dirname, "../../../logs");
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const datetoString = () => {
  const offset = new Date().getTimezoneOffset();
  const yourDate = new Date(new Date().getTime() + offset * 60 * 1000);
  return yourDate.toISOString().split("T")[0];
};

export default createLogger({
  format: format.combine(
    format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    format.json()
  ),
  transports: [
    new transports.File({
      maxsize: 512000,
      filename: path.join(logsDir, `log-${config.apiName}-${datetoString()}.log`),
    }),
    new transports.Console({ level: "debug" }),
  ],
});