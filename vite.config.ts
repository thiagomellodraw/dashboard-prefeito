import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { execFile } from 'child_process';

const SHARED_DATA_FILE = path.resolve(import.meta.dirname, './shared-processes.json');
const SHARED_GSHEETS_FILE = path.resolve(import.meta.dirname, './shared-gsheets.json');

const gsheetsFetchCache = new Map<string, { base64: string; timestamp: number }>();
const CACHE_TTL_MS = 45_000;

function extractGoogleSpreadsheetId(rawUrl: string): string | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;
  if (/\/spreadsheets\/d\/e\//.test(trimmed)) return null;
  const idMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (idMatch) return idMatch[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

function extractGoogleSpreadsheetExportUrl(rawUrl: string): string | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;

  // Published to web link: /spreadsheets/d/e/2PACX-.../pub...
  const pubMatch = trimmed.match(/\/spreadsheets\/d\/e\/([a-zA-Z0-9-_]+)/);
  if (pubMatch) {
    return `https://docs.google.com/spreadsheets/d/e/${pubMatch[1]}/pub?output=xlsx`;
  }

  // Standard Google Sheets link: /spreadsheets/d/SPREADSHEET_ID/...
  const idMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (idMatch) {
    return `https://docs.google.com/spreadsheets/d/${idMatch[1]}/export?format=xlsx`;
  }

  // Direct ID passed
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) {
    return `https://docs.google.com/spreadsheets/d/${trimmed}/export?format=xlsx`;
  }

  return null;
}

function exportViaAuthenticatedGsheetsCli(spreadsheetId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const tmpFile = path.join(
      os.tmpdir(),
      `gsheet_sync_${spreadsheetId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.xlsx`
    );

    execFile(
      'cmd.exe',
      ['/c', 'gsheets', 'readonly', 'export', spreadsheetId, tmpFile, '--format', 'xlsx'],
      { timeout: 30_000 },
      (err, _stdout, stderr) => {
        if (err) {
          try { if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile); } catch { /* ignore */ }
          reject(new Error(stderr || err.message));
          return;
        }
        try {
          const buf = fs.readFileSync(tmpFile);
          fs.unlinkSync(tmpFile);
          resolve(buf.toString('base64'));
        } catch (readErr) {
          reject(readErr);
        }
      }
    );
  });
}

function localNetworkSyncPlugin(): Plugin {
  return {
    name: 'local-network-sync',
    configureServer(server) {
      // 1. Shared processes endpoint
      server.middlewares.use('/api/processes', (req, res) => {
        res.setHeader('Content-Type', 'application/json');

        if (req.method === 'GET') {
          try {
            if (fs.existsSync(SHARED_DATA_FILE)) {
              const content = fs.readFileSync(SHARED_DATA_FILE, 'utf-8');
              res.end(content || '[]');
              return;
            }
          } catch (err) {
            console.error('Error reading shared-processes.json:', err);
          }
          res.end('[]');
          return;
        }

        if (req.method === 'POST') {
          let body = '';
          req.on('data', chunk => {
            body += chunk.toString();
          });
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body || '[]');
              if (Array.isArray(parsed)) {
                fs.writeFileSync(SHARED_DATA_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
                res.statusCode = 200;
                res.end(JSON.stringify({ ok: true, count: parsed.length }));
                return;
              }
            } catch (err) {
              console.error('Error writing shared-processes.json:', err);
            }
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false }));
          });
          return;
        }

        res.statusCode = 405;
        res.end(JSON.stringify({ error: 'Method not allowed' }));
      });

      // 2. Shared Google Sheets configuration endpoint (per Secretariat)
      server.middlewares.use('/api/gsheets-config', (req, res) => {
        res.setHeader('Content-Type', 'application/json');

        if (req.method === 'GET') {
          try {
            if (fs.existsSync(SHARED_GSHEETS_FILE)) {
              const content = fs.readFileSync(SHARED_GSHEETS_FILE, 'utf-8');
              res.end(content || '{"autoSync":true,"sheets":{}}');
              return;
            }
          } catch (err) {
            console.error('Error reading shared-gsheets.json:', err);
          }
          res.end('{"autoSync":true,"sheets":{}}');
          return;
        }

        if (req.method === 'POST') {
          let body = '';
          req.on('data', chunk => {
            body += chunk.toString();
          });
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body || '{}');
              if (parsed && typeof parsed === 'object') {
                fs.writeFileSync(SHARED_GSHEETS_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
                res.statusCode = 200;
                res.end(JSON.stringify({ ok: true }));
                return;
              }
            } catch (err) {
              console.error('Error writing shared-gsheets.json:', err);
            }
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false }));
          });
          return;
        }

        res.statusCode = 405;
        res.end(JSON.stringify({ error: 'Method not allowed' }));
      });

      // 3. Server-side Google Sheets proxy fetcher (public link + authenticated Drive fallback)
      server.middlewares.use('/api/gsheets-fetch', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        try {
          const urlObj = new URL(req.url || '', 'http://localhost');
          const rawSheetUrl = urlObj.searchParams.get('url') || '';
          const forceRefresh = urlObj.searchParams.get('force') === '1';
          const exportUrl = extractGoogleSpreadsheetExportUrl(rawSheetUrl);
          const spreadsheetId = extractGoogleSpreadsheetId(rawSheetUrl);

          if (!exportUrl) {
            res.statusCode = 400;
            res.end(JSON.stringify({
              ok: false,
              error: 'Link inválido. Cole o link completo da Planilha Google (docs.google.com/spreadsheets/d/...).'
            }));
            return;
          }

          const cacheKey = spreadsheetId || exportUrl;
          const cached = gsheetsFetchCache.get(cacheKey);
          if (!forceRefresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true, base64: cached.base64, cached: true }));
            return;
          }

          // First try direct public export (fast, zero API quota)
          const response = await fetch(exportUrl, {
            redirect: 'follow',
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) DashboardPrefeitoSync/1.0'
            }
          });

          const contentType = response.headers.get('content-type') || '';
          if (response.ok && !contentType.includes('text/html')) {
            const arrayBuf = await response.arrayBuffer();
            const base64 = Buffer.from(arrayBuf).toString('base64');
            gsheetsFetchCache.set(cacheKey, { base64, timestamp: Date.now() });
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true, base64 }));
            return;
          }

          // Fallback: export via authenticated Google Sheets CLI (works for private / email-restricted sheets!)
          if (spreadsheetId) {
            try {
              const base64 = await exportViaAuthenticatedGsheetsCli(spreadsheetId);
              gsheetsFetchCache.set(cacheKey, { base64, timestamp: Date.now() });
              res.statusCode = 200;
              res.end(JSON.stringify({ ok: true, base64, auth: true }));
              return;
            } catch (cliErr: any) {
              console.error(`Authenticated export failed for ${spreadsheetId}:`, cliErr?.message);
            }
          }

          res.statusCode = 200;
          res.end(JSON.stringify({
            ok: false,
            error: 'A planilha está privada. No Google Planilhas, clique em "Compartilhar" -> "Qualquer pessoa com o link".'
          }));
        } catch (err: any) {
          res.statusCode = 200;
          res.end(JSON.stringify({
            ok: false,
            error: `Erro de conexão ao buscar planilha: ${err?.message || 'Erro desconhecido'}`
          }));
        }
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), localNetworkSyncPlugin()],
  server: {
    host: true,
    port: 5180,
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
});
