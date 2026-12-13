import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { handleRequest } from './server/router.js';

function apiPlugin() {
  return {
    name: 'llb-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] == null) process.env[key] = value;
      }
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next();
        try {
          await handleRequest(req, res);
        } catch {
          if (!res.writableEnded) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ erro: 'Não foi possível concluir agora.' }));
          }
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), apiPlugin()],
  server: { host: '0.0.0.0', allowedHosts: true },
  preview: { host: '0.0.0.0', allowedHosts: true },
});
