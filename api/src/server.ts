import config from "./utils/config";
import createLogger from "./utils/logger";
import app from "./app";

const { apiPort, apiName } = config;

app.listen(apiPort, () => {
  createLogger.info({
    message: `${apiName} listening on port ${apiPort}`,
    environment: config.nodeEnv,
  });
  console.log(`🚀 ${apiName} server running on http://localhost:${apiPort}`);
});