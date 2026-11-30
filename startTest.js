process.env.DOTENV_CONFIG_PATH = '.env.test';
process.env.PORT = '5001';

const { startServer } = await import('./index.js');
await startServer();
