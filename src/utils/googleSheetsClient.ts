import * as XLSX from 'xlsx';

export function extractSpreadsheetId(rawUrl: string): string | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;
  if (/\/spreadsheets\/d\/e\//.test(trimmed)) return null;
  const idMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (idMatch) return idMatch[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

function base64ToFile(base64: string, filename: string): File {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return new File([bytes], filename, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function formatGvizCell(cell: any): string {
  if (!cell) return '';
  if (cell.f !== undefined && cell.f !== null && String(cell.f).trim() !== '') {
    return String(cell.f).trim();
  }
  if (cell.v === undefined || cell.v === null) return '';
  const val = cell.v;
  if (typeof val === 'string') {
    const gvizDate = val.match(/^Date\((\d+),(\d+),(\d+)/);
    if (gvizDate) {
      const y = Number(gvizDate[1]);
      const m = Number(gvizDate[2]) + 1;
      const d = Number(gvizDate[3]);
      return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
    }
    return val.trim();
  }
  return String(val).trim();
}

function fetchGvizJsonp(spreadsheetId: string, sheetName?: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const cbName = `__gsheetGvizCb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const script = document.createElement('script');
    let settled = false;

    const cleanup = () => {
      try {
        delete (window as any)[cbName];
      } catch {
        (window as any)[cbName] = undefined;
      }
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(
          new Error(
            'Tempo esgotado ao ler a Planilha Google. Verifique se ela está compartilhada como "Qualquer pessoa com o link".'
          )
        );
      }
    }, 15000);

    (window as any)[cbName] = (response: any) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      if (!response || response.status === 'error') {
        const msg =
          response?.errors?.[0]?.detailed_message ||
          response?.errors?.[0]?.message ||
          'Planilha privada ou inacessível.';
        reject(new Error(msg));
      } else {
        resolve(response);
      }
    };

    const sheetParam = sheetName ? `&sheet=${encodeURIComponent(sheetName)}` : '';
    script.src = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:json;responseHandler:${cbName}${sheetParam}`;
    script.async = true;
    script.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      reject(
        new Error(
          'A planilha está privada. No Google Planilhas, clique em "Compartilhar" -> "Qualquer pessoa com o link".'
        )
      );
    };

    document.head.appendChild(script);
  });
}

async function fetchSheetDirectlyViaBrowser(
  spreadsheetId: string,
  secretariat: string
): Promise<File> {
  let gviz: any;
  try {
    gviz = await fetchGvizJsonp(spreadsheetId, 'Preenchimento_Secretarias');
  } catch {
    // Fallback to default first tab if tab was renamed
    gviz = await fetchGvizJsonp(spreadsheetId);
  }

  const table = gviz?.table;
  const cols: any[] = table?.cols || [];
  const rows: any[] = table?.rows || [];

  const matrix: string[][] = [];
  const headerLabels = cols.map(c => String(c?.label || '').trim());
  if (headerLabels.some(h => h.length > 0)) {
    matrix.push(headerLabels);
  }

  for (const row of rows) {
    const cells = row?.c || [];
    const arr = cols.map((_, idx) => formatGvizCell(cells[idx]));
    if (arr.some(v => v.length > 0)) {
      matrix.push(arr);
    }
  }

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(matrix);
  XLSX.utils.book_append_sheet(wb, ws, 'Preenchimento_Secretarias');
  const outBytes = new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
  return new File([outBytes], `${secretariat}.xlsx`, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export async function fetchGoogleSheetAsExcelFile(
  targetUrl: string,
  secretariat: string,
  forceRefresh = false
): Promise<{ ok: true; file: File } | { ok: false; error: string }> {
  // 1. Try local Vite backend proxy first (works locally even for private sheets)
  try {
    const forceParam = forceRefresh ? '&force=1' : '';
    const res = await fetch(
      `/api/gsheets-fetch?url=${encodeURIComponent(targetUrl)}${forceParam}`
    );
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data.ok && data.base64) {
        return {
          ok: true,
          file: base64ToFile(data.base64, `${secretariat}.xlsx`),
        };
      }
      // If local API explicitly returned a JSON error, still try browser JSONP just in case
    }
  } catch {
    // Running on static hosting (GitHub Pages) -> fall through to direct browser JSONP
  }

  // 2. Direct browser sync via Google Visualization JSONP (works on GitHub Pages with ZERO CORS issues!)
  const spreadsheetId = extractSpreadsheetId(targetUrl);
  if (!spreadsheetId) {
    return {
      ok: false,
      error:
        'Link inválido. Cole o link completo da Planilha Google (docs.google.com/spreadsheets/d/...).',
    };
  }

  try {
    const file = await fetchSheetDirectlyViaBrowser(spreadsheetId, secretariat);
    return { ok: true, file };
  } catch (err: any) {
    return {
      ok: false,
      error:
        err?.message ||
        'Não foi possível ler a planilha online. Verifique se ela está compartilhada como "Qualquer pessoa com o link".',
    };
  }
}
