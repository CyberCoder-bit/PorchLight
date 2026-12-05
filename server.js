// PorchLight entry point. Run with:  npm start
//
// On first run this creates data/db.json with fictional demo data.

import path from 'node:path';
import { loadDotEnv, buildConfig, ROOT_DIR } from './src/config.js';
import { Store } from './src/store.js';
import { createApp } from './src/app.js';
import { createNodeServer } from './src/node-server.js';
import { resolveSparkMode, createSparkService } from './src/sparks/index.js';

loadDotEnv();
const config = buildConfig();

const store = new Store(config.dataFile, { defaultThreshold: config.riskThresholdDays });
const { seeded } = store.open();

const modeInfo = await resolveSparkMode(config);
const sparks = createSparkService(config, modeInfo);

const demo = { coordinatorButton: config.demoCoordinatorButton, autoResetHours: config.demoAutoResetHours };
const server = createNodeServer({ handle: createApp({ store, sparks, demo }), publicDir: path.join(ROOT_DIR, 'public') });

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\nPort ${config.port} is already in use. Try:  PORT=3001 npm start\n`);
    process.exit(1);
  }
  throw err;
});

server.listen(config.port, config.host, () => {
  const url = `http://localhost:${server.address().port}`;
  console.log('');
  console.log('  PorchLight is running.');
  console.log(`  Open ${url} in your browser.`);
  console.log('');
  console.log(`  Data:  ${config.dataFile}${seeded ? ' (created with demo data)' : ''}`);
  console.log(`  AI:    ${modeInfo.effective.toUpperCase()} mode. ${modeInfo.reason}`);
  if (modeInfo.warning) console.log(`  Note:  ${modeInfo.warning}`);
  if (demo.coordinatorButton) console.log('  Demo:  one-click coordinator sign-in is ON (for presenting; never on a public site)');
  if (demo.autoResetHours) console.log(`  Demo:  demo data starts over every ${demo.autoResetHours} hours`);
  console.log('  Stop:  press Ctrl+C');
  console.log('');
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 500).unref();
  });
}
