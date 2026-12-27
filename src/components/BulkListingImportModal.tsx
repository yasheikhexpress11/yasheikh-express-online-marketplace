import { Download, FileSpreadsheet, UploadCloud, X } from 'lucide-react';
import { useMemo, useState } from 'react';

export interface BulkImportRow {
  category: string;
  title: string;
  price: string;
  location: string;
  description: string;
  brand?: string;
  sizes?: string[];
  colors?: string[];
  videoUrl?: string;
  featured?: boolean;
  valid: boolean;
  issue?: string;
}

const TEMPLATE_CSV = [
  'category,title,price,location,description,brand,sizes,colors,videoUrl,featured',
  'Land,"2 Residential Plots Near Polo Roundabout","₦18,500,000","Polo, Maiduguri","Fenced dry land with accessible road and survey plan ready.","","","",false',
  'Houses for Sale,"4-Bedroom Duplex in Old GRA","₦75,000,000","Old GRA, Maiduguri","Spacious family duplex with borehole, solar inverter, and ample parking.","","","",true',
].join('\n');

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function parseCsv(text: string): BulkImportRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const firstCells = parseCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader = firstCells.includes('title') || firstCells.includes('category');
  const headers = hasHeader
    ? firstCells
    : ['category', 'title', 'price', 'location', 'description', 'brand', 'sizes', 'colors', 'videourl', 'featured'];
  const dataLines = hasHeader ? lines.slice(1) : lines;

  return dataLines.slice(0, 100).map((line) => {
    const cells = parseCsvLine(line);
    const get = (key: string) => {
      const idx = headers.indexOf(key);
      return idx >= 0 ? (cells[idx] || '').trim() : '';
    };
    const category = get('category') || 'Land';
    const title = get('title');
    const price = get('price');
    const location = get('location') || 'Maiduguri, Borno State';
    const description = get('description') || `${title} available in ${location}.`;
    const brand = get('brand');
    const sizes = get('sizes')
      ? get('sizes')
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const colors = get('colors')
      ? get('colors')
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const videoUrl = get('videourl') || get('video_url');
    const featured = ['true', 'yes', '1'].includes(get('featured').toLowerCase());
    const valid = Boolean(title && price);
    const issue = !title ? 'Missing title' : !price ? 'Missing price' : undefined;
    return { category, title, price, location, description, brand, sizes, colors, videoUrl, featured, valid, issue };
  });
}

interface BulkListingImportModalProps {
  open: boolean;
  onClose: () => void;
  onImportRows: (rows: BulkImportRow[]) => Promise<void>;
}

export function BulkListingImportModal({
  open,
  onClose,
  onImportRows,
}: BulkListingImportModalProps) {
  const [csvText, setCsvText] = useState('');
  const [excluded, setExcluded] = useState<Record<number, boolean>>({});
  const [importing, setImporting] = useState(false);

  const parsedRows = useMemo(() => parseCsv(csvText), [csvText]);
  const selectedRows = parsedRows.filter((r, i) => r.valid && !excluded[i]);

  if (!open) return null;

  function downloadTemplate() {
    const blob = new Blob([TEMPLATE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yasheikh-listings-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setExcluded({});
  }

  async function handleConfirm() {
    if (selectedRows.length === 0) return;
    setImporting(true);
    try {
      await onImportRows(selectedRows);
      setCsvText('');
      setExcluded({});
      onClose();
    } finally {
      setImporting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Bulk CSV Listing Import"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-panel" style={{ maxWidth: 720 }}>
        <div className="modal-head">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-[var(--orange)]" aria-hidden="true" />
            <div>
              <h3>Bulk CSV Listing Import</h3>
              <p className="text-xs text-[var(--muted)]">
                Upload up to 100 listings at once from a spreadsheet (CSV)
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Close
          </button>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-outline btn-sm" onClick={downloadTemplate}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download CSV Template
          </button>
          <label className="btn btn-navy btn-sm cursor-pointer">
            <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
            Choose .CSV File
            <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => void handleFile(e)} />
          </label>
        </div>

        <div className="form-group">
          <label htmlFor="bulkCsvInput">Or Paste CSV Rows Directly</label>
          <textarea
            id="bulkCsvInput"
            value={csvText}
            onChange={(e) => {
              setCsvText(e.target.value);
              setExcluded({});
            }}
            placeholder={TEMPLATE_CSV}
            style={{ minHeight: 110, fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}
          />
        </div>

        {parsedRows.length > 0 && (
          <div className="mb-3 max-h-[220px] overflow-y-auto rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] p-2">
            <div className="mb-1.5 text-[11px] font-bold text-[var(--heading)]">
              Preview ({selectedRows.length} valid selected / {parsedRows.length} parsed)
            </div>
            <div className="space-y-1">
              {parsedRows.map((row, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-2 rounded border border-[var(--divider)] bg-[var(--card)] p-2 text-xs"
                >
                  <input
                    type="checkbox"
                    disabled={!row.valid}
                    checked={row.valid && !excluded[idx]}
                    onChange={(e) =>
                      setExcluded((prev) => ({ ...prev, [idx]: !e.target.checked }))
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <strong className="truncate">{row.title || '(Missing Title)'}</strong>
                      <span className="badge badge-cat" style={{ marginBottom: 0 }}>
                        {row.category}
                      </span>
                      {!row.valid && (
                        <span className="badge badge-sold" style={{ marginBottom: 0 }}>
                          {row.issue}
                        </span>
                      )}
                      {row.featured && (
                        <span className="badge badge-warn" style={{ marginBottom: 0 }}>
                          Featured
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                      {row.price || '—'} &bull; {row.location}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-orange btn-sm"
            disabled={importing || selectedRows.length === 0}
            onClick={() => void handleConfirm()}
          >
            {importing ? 'Importing...' : `Import ${selectedRows.length} Listing${selectedRows.length === 1 ? '' : 's'}`}
          </button>
        </div>
      </div>
    </div>
  );
}
