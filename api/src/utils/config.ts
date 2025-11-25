import cnf from "dotenv";
cnf.config();

const config = {
  apiName: process.env.API_NAME || "api-excel",
  apiPort: parseInt(process.env.API_PORT || "3000"),
  apiKey: process.env.API_KEY || "1234",
  nodeEnv: process.env.NODE_ENV || "development",
  
  // Database
  databaseUrl: process.env.DATABASE_URL || "",
  dbHost: process.env.DB_HOST || "localhost",
  dbName: process.env.DB_NAME || "postgres",
  dbUser: process.env.DB_USER || "postgres",
  dbPassword: process.env.DB_PASSWORD || "password",
  dbPort: parseInt(process.env.DB_PORT || "5432"),
};

export default config;