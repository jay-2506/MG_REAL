const http = require('http');
const app = require('./src/app');
const { env, assertProductionSecrets } = require('./src/config/env');
const { connectDB, disconnectDB } = require('./src/config/db');

let server;

async function startServer() {
  assertProductionSecrets();
  await connectDB();

  server = http.createServer(app);

  server.listen(env.PORT, () => {
    console.log(`MG REALTY API running on port ${env.PORT} (${env.NODE_ENV})`);
  });
}

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});
