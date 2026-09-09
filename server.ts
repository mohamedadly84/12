import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { app as apiApp } from './server/src/app';

async function startServer() {
  const mainApp = express();
  const PORT = process.env.PORT || 3000;

  // Mount Central Backend API Routes (/api/v1)
  mainApp.use(apiApp);

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    mainApp.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    mainApp.use(express.static(distPath));
    mainApp.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  mainApp.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Treasury Management System running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
