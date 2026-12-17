import { config } from './config/env.js';
import { connectDb, disconnectDb } from './db.js';
import { buildApp } from './app.js';

await connectDb(config.MONGODB_URI);
const app = buildApp({ clientOrigin: config.CLIENT_ORIGIN });
const httpServer = app.listen(config.PORT, () => {
  process.stdout.write(`IncidentDesk server listening on :${config.PORT}\n`);
});

async function shutdown() {
  httpServer.close();
  await disconnectDb();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
