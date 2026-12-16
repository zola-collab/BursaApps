import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_CODES = [
  '5398', // Gamuda
  '5347', // Tenaga Nasional
  '3867', // MPI
  '0138', // Zetrix AI
  '6742', // YTL Power
  '7160', // Pentamaster
  '1155', // Maybank
  '1295', // Public Bank
  '1023', // CIMB Group
];

interface QuoteEntry {
  code: string;
  price: number;
  prevClose: number | null;
  changePct: number | null;
}

const quoteCache = new Map<string, { data: QuoteEntry; fetchedAt: number }>();
const CACHE_TTL_MS = 30_000;

async function fetchBursaQuote(code: string): Promise<QuoteEntry | null> {
  const cached = quoteCache.get(code);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const url = `https://query2.finance.yahoo.com/v8/finance/chart/${code}.KL?interval=1d&range=1d`;
    const response = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!response.ok) return null;
    const json = (await response.json()) as {
      chart?: {
        result?: Array<{
          meta?: {
            regularMarketPrice?: number;
            chartPreviousClose?: number;
            regularMarketChangePercent?: number;
          };
        }>;
      };
    };

    const meta = json?.chart?.result?.[0]?.meta;
    if (!meta || typeof meta.regularMarketPrice !== 'number') {
      return null;
    }

    const entry: QuoteEntry = {
      code,
      price: Number(meta.regularMarketPrice.toFixed(4)),
      prevClose:
        typeof meta.chartPreviousClose === 'number'
          ? Number(meta.chartPreviousClose.toFixed(4))
          : null,
      changePct:
        typeof meta.regularMarketChangePercent === 'number'
          ? Number(meta.regularMarketChangePercent.toFixed(2))
          : null,
    };

    quoteCache.set(code, { data: entry, fetchedAt: Date.now() });
    return entry;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.get('/api/bursa-prices', async (req, res) => {
    const rawCodes =
      typeof req.query.codes === 'string' ? req.query.codes : '';
    const requestedCodes = rawCodes
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d{4}$/.test(s));

    const codes =
      requestedCodes.length > 0 ? requestedCodes.slice(0, 30) : DEFAULT_CODES;

    const results = await Promise.all(codes.map((c) => fetchBursaQuote(c)));
    const prices: Record<string, QuoteEntry> = {};

    for (const item of results) {
      if (item) {
        prices[item.code] = item;
      }
    }

    res.json({
      updatedAt: new Date().toISOString(),
      prices,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`BursaTrack server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
