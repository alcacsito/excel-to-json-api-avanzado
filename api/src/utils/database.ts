import pg from "pg";
import config from "./config";
import createLogger from "./logger";

const { Pool } = pg;

const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: { rejectUnauthorized: false },
  keepAlive: true,
  max: 20,
  options: "-c timezone=America/Santiago",
});

pool.connect(function (err) {
  if (err) {
    createLogger.error({
      util: "database",
      error: err.message,
    });
    return;
  }

  createLogger.info({
    util: "database",
    message: "Database connected successfully",
  });
});

export default pool;