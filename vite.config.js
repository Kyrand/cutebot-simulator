import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

const LOG = path.resolve('logs/browser.log');

// Receives console output posted by dev-log.js and appends it to logs/browser.log.
function browserLog() {
  return {
    name: 'browser-log',
    apply: 'serve',
    configureServer(server) {
      fs.mkdirSync(path.dirname(LOG), { recursive: true });
      fs.appendFileSync(LOG, `\n===== vite dev started ${new Date().toISOString()} =====\n`);
      server.middlewares.use('/__log', (req, res) => {
        let body = '';
        req.on('data', (c) => { body += c; });
        req.on('end', () => { fs.appendFileSync(LOG, body); res.statusCode = 204; res.end(); });
      });
    },
    transformIndexHtml(html) {
      return html.replace('<head>', '<head>\n<script src="/dev-log.js"></script>');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [browserLog()],
  server: { host: '127.0.0.1', port: 5180, strictPort: true, open: false },
  build: { outDir: 'dist' },
  optimizeDeps: { entries: ['index.html'] },
});
