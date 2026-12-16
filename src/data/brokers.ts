import { STOCK_CATALOG } from './initialData';

export interface MalaysianBroker {
  id: string;
  name: string;
  institution: string;
  portalUrl: string;
  csvTip: string;
}

export const MALAYSIAN_BROKERS: MalaysianBroker[] = [
  {
    id: 'mplus',
    name: 'M+ Online',
    institution: 'Malacca Securities',
    portalUrl: 'https://www.mplusonline.com.my',
    csvTip: 'Export Order History / Contract Note as CSV from M+ Web or App.',
  },
  {
    id: 'rakuten',
    name: 'Rakuten Trade',
    institution: 'Rakuten Trade Malaysia',
    portalUrl: 'https://www.rakutentrade.my',
    csvTip: 'Download Transaction History CSV under Portfolio > Order Status.',
  },
  {
    id: 'maybank',
    name: 'Maybank Trade',
    institution: 'Maybank Investment Bank',
    portalUrl: 'https://www.maybank2u.com.my',
    csvTip: 'Export Contract Statements / Trade Summary from Maybank Trade.',
  },
  {
    id: 'cgsi',
    name: 'CGS International',
    institution: 'CGS International (iTrade)',
    portalUrl: 'https://www.cgsi.com.my',
    csvTip: 'Export Executed Orders CSV via CGS iTrade Order Book.',
  },
  {
    id: 'rhb',
    name: 'RHB TradeSmart',
    institution: 'RHB Investment Bank',
    portalUrl: 'https://www.rhbtradesmart.com',
    csvTip: 'Download Order History CSV from TradeSmart Portfolio & Reports.',
  },
  {
    id: 'kenanga',
    name: 'Kenanga (KenTrade)',
    institution: 'Kenanga Investment Bank',
    portalUrl: 'https://www.kentrade.com.my',
    csvTip: 'Export Contract Statement CSV via KenTrade Transaction History.',
  },
  {
    id: 'hlb',
    name: 'Hong Leong eBroking',
    institution: 'HLeBroking',
    portalUrl: 'https://www.hlebroking.com',
    csvTip: 'Export Executed Trades CSV under Account > Contract History.',
  },
  {
    id: 'moomoo',
    name: 'Moomoo MY',
    institution: 'Futu Malaysia',
    portalUrl: 'https://www.moomoo.com/my',
    csvTip: 'Export MY Stock Orders CSV via Moomoo Desktop > Order Records.',
  },
];

export interface ParsedBrokerTrade {
  lineNumber: number;
  type: 'beli' | 'jual';
  stockName: string;
  stockCode: string;
  price: number;
  units: number;
  timestamp: string;
}

export interface CsvParseResult {
  trades: ParsedBrokerTrade[];
  errors: string[];
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result.map((cell) => cell.replace(/^"|"$/g, '').trim());
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parseTradeType(raw: string): 'beli' | 'jual' | null {
  const clean = raw.trim().toLowerCase();
  if (['buy', 'b', 'beli', 'long'].includes(clean)) return 'beli';
  if (['sell', 's', 'jual', 'short'].includes(clean)) return 'jual';
  return null;
}

function cleanNumber(raw: string): number {
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  return parseFloat(cleaned);
}

function extractStockCode(rawCode: string, rawName: string): {
  code: string;
  name: string;
} {
  const codeMatch = rawCode.match(/(\d{4})/) || rawName.match(/(\d{4})/);
  const matchedCode = codeMatch ? codeMatch[1] : '';

  if (matchedCode) {
    const catalog = STOCK_CATALOG.find((c) => c.code === matchedCode);
    return {
      code: matchedCode,
      name: rawName && !/^\d{4}/.test(rawName) ? rawName : catalog?.name || matchedCode,
    };
  }

  const byName = STOCK_CATALOG.find(
    (c) =>
      c.name.toLowerCase() === rawName.toLowerCase() ||
      rawName.toLowerCase().includes(c.name.toLowerCase())
  );

  if (byName) {
    return { code: byName.code, name: byName.name };
  }

  return {
    code: rawCode.replace(/\.KL$/i, '').slice(0, 8) || '0000',
    name: rawName || rawCode || 'Unknown Counter',
  };
}

export function parseBrokerCsv(rawText: string): CsvParseResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { trades: [], errors: [] };
  }

  const firstCells = splitCsvLine(lines[0]).map(normalizeHeader);
  const hasHeader = firstCells.some((c) =>
    [
      'date',
      'tarikh',
      'type',
      'side',
      'action',
      'jenis',
      'stock',
      'counter',
      'symbol',
      'kaunter',
      'code',
      'price',
      'harga',
      'units',
      'qty',
      'quantity',
    ].includes(c)
  );

  const startIndex = hasHeader ? 1 : 0;

  // Map column indices dynamically if header exists
  const findIdx = (candidates: string[], fallback: number) => {
    if (!hasHeader) return fallback;
    const found = firstCells.findIndex((h) => candidates.includes(h));
    return found !== -1 ? found : -1;
  };

  const idxDate = findIdx(['date', 'tarikh', 'tradedate', 'time'], 0);
  const idxType = findIdx(['type', 'side', 'action', 'jenis', 'buysell'], 1);
  const idxName = findIdx(['stock', 'stockname', 'counter', 'name', 'kaunter', 'symbol'], 2);
  const idxCode = findIdx(['code', 'stockcode', 'kod', 'ticker'], 3);
  const idxPrice = findIdx(['price', 'unitprice', 'harga', 'execprice', 'avgprice'], 4);
  const idxUnits = findIdx(['units', 'unit', 'qty', 'quantity', 'jumlahunit', 'shares'], 5);

  const trades: ParsedBrokerTrade[] = [];
  const errors: string[] = [];

  for (let i = startIndex; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const lineNum = i + 1;

    const rawDate = idxDate >= 0 ? cells[idxDate] || '' : '';
    const rawType = idxType >= 0 ? cells[idxType] || '' : '';
    const rawName = idxName >= 0 ? cells[idxName] || '' : '';
    const rawCode = idxCode >= 0 ? cells[idxCode] || '' : '';
    const rawPrice = idxPrice >= 0 ? cells[idxPrice] || '' : '';
    const rawUnits = idxUnits >= 0 ? cells[idxUnits] || '' : '';

    const type = parseTradeType(rawType);
    const price = cleanNumber(rawPrice);
    const units = Math.round(cleanNumber(rawUnits));
    const { code, name } = extractStockCode(rawCode, rawName);

    if (!type) {
      errors.push(`Line ${lineNum}: Unrecognized trade type "${rawType || '-'}". Use BUY or SELL.`);
      continue;
    }
    if (Number.isNaN(price) || price <= 0) {
      errors.push(`Line ${lineNum}: Invalid price "${rawPrice || '-'}".`);
      continue;
    }
    if (Number.isNaN(units) || units <= 0) {
      errors.push(`Line ${lineNum}: Invalid unit quantity "${rawUnits || '-'}".`);
      continue;
    }

    let timestamp = new Date().toISOString();
    if (rawDate) {
      const parsedDate = new Date(rawDate);
      if (!Number.isNaN(parsedDate.getTime())) {
        timestamp = parsedDate.toISOString();
      }
    }

    trades.push({
      lineNumber: lineNum,
      type,
      stockName: name,
      stockCode: code,
      price,
      units,
      timestamp,
    });
  }

  return { trades, errors };
}

export const SAMPLE_BROKER_CSV = `Date,Type,Stock,Code,Price,Units
2026-12-15,BUY,Gamuda,5398,4.35,500
2026-12-15,BUY,YTL Power,6742,3.52,1000
2026-12-15,BUY,Maybank,1155,9.83,200`;
