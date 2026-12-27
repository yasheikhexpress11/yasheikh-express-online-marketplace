import React, { useState } from 'react';
import { Listing } from '../../types/marketplace.ts';

function readFileDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

function getMimeFromFilename(file: File): string {
  if (file.type) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.docx'))
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (lower.endsWith('.xlsx'))
    return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (lower.endsWith('.pptx'))
    return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  return 'text/plain';
}

export function VisionDocsMatchTab({
  listings,
  onSelectListing,
}: {
  listings: Listing[];
  onSelectListing: (id: string) => void;
}) {
  // Image Analysis
  const [imgPrompt, setImgPrompt] = useState(
    'Analyze this property, vehicle, or product photo for buyers in Maiduguri. Highlight condition, features, and what to verify during inspection.'
  );
  const [imgPreview, setImgPreview] = useState<string>('');
  const [imgMime, setImgMime] = useState('image/jpeg');
  const [imgResult, setImgResult] = useState('');
  const [imgLoading, setImgLoading] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);

  // Document Understanding
  const [docPrompt, setDocPrompt] = useState(
    'Summarize this property deed, tenancy agreement, receipt, or spreadsheet. Highlight parties, amounts, dates, and items to double-check.'
  );
  const [docResult, setDocResult] = useState('');
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);

  // Semantic Smart Match
  const [matchQuery, setMatchQuery] = useState('');
  const [matchImg, setMatchImg] = useState<{ data: string; mime: string } | null>(null);
  const [matches, setMatches] = useState<Array<{ listing: Listing; score: number }>>([]);
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);

  async function handleImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileDataUrl(file);
    setImgPreview(dataUrl);
    setImgMime(file.type || 'image/jpeg');
    setImgResult('');
    setImgError(null);
  }

  async function runImageAnalysis() {
    if (!imgPreview) return;
    setImgLoading(true);
    setImgError(null);
    setImgResult('');
    try {
      const res = await fetch('/api/ai/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imgPreview,
          mimeType: imgMime,
          prompt: imgPrompt,
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      setImgResult(data.text || '');
    } catch (err) {
      setImgError(err instanceof Error ? err.message : String(err));
    } finally {
      setImgLoading(false);
    }
  }

  async function handleDocUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocLoading(true);
    setDocError(null);
    setDocResult('');
    try {
      const dataUrl = await readFileDataUrl(file);
      const res = await fetch('/api/ai/analyze-doc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          docBase64: dataUrl,
          mimeType: getMimeFromFilename(file),
          fileName: file.name,
          prompt: docPrompt,
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      setDocResult(data.text || '');
    } catch (err) {
      setDocError(err instanceof Error ? err.message : String(err));
    } finally {
      setDocLoading(false);
    }
  }

  async function runSmartMatch(e: React.FormEvent) {
    e.preventDefault();
    if (!listings.length) {
      setMatchError('No listings have been published yet. Please add a listing first.');
      return;
    }
    setMatchLoading(true);
    setMatchError(null);
    setMatches([]);
    try {
      const res = await fetch('/api/ai/smart-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryText: matchQuery,
          imageBase64: matchImg?.data,
          imageMimeType: matchImg?.mime,
          listings: listings.map((l) => ({
            id: l.id,
            title: l.title,
            category: l.category,
            price: l.price,
            location: l.location,
            description: l.description,
          })),
        }),
      });
      const data = (await res.json()) as {
        matches?: Array<{ id: string; score: number }>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      const ranked = (data.matches || [])
        .map((m) => {
          const found = listings.find((l) => l.id === m.id);
          return found ? { listing: found, score: m.score } : null;
        })
        .filter((x): x is { listing: Listing; score: number } => Boolean(x));
      setMatches(ranked);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : String(err));
    } finally {
      setMatchLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Image Analysis */}
      <div className="ysx-card" style={{ padding: '1rem' }}>
        <h3 style={{ color: 'var(--heading)', fontWeight: 800, fontSize: '0.98rem', marginBottom: '0.35rem' }}>
          Property &amp; Item Photo Analysis
        </h3>
        <div className="form-group">
          <label htmlFor="visionFile">Select Image</label>
          <input id="visionFile" type="file" accept="image/*" onChange={(e) => void handleImagePick(e)} />
        </div>
        {imgPreview && (
          <img
            src={imgPreview}
            alt="Preview"
            style={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 6, marginBottom: '0.5rem' }}
          />
        )}
        <div className="form-group">
          <label htmlFor="visionPrompt">Inspection Question</label>
          <input
            id="visionPrompt"
            type="text"
            value={imgPrompt}
            onChange={(e) => setImgPrompt(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="btn btn-orange btn-sm"
          disabled={!imgPreview || imgLoading}
          onClick={() => void runImageAnalysis()}
        >
          {imgLoading ? 'Analyzing...' : 'Analyze Image'}
        </button>
        {imgError && (
          <div className="status-banner status-banner-danger">
            {imgError}
          </div>
        )}
        {imgResult && (
          <div className="chat-msg admin-reply" style={{ marginTop: '0.6rem', whiteSpace: 'pre-wrap' }}>
            <div className="chat-meta">Image Analysis</div>
            <div>{imgResult}</div>
          </div>
        )}
      </div>

      {/* Document Understanding */}
      <div className="ysx-card" style={{ padding: '1rem' }}>
        <h3 style={{ color: 'var(--heading)', fontWeight: 800, fontSize: '0.98rem', marginBottom: '0.35rem' }}>
          Document Understanding (Deeds, Agreements &amp; Receipts)
        </h3>
        <div className="form-group">
          <label htmlFor="docPrompt">Prompt</label>
          <input
            id="docPrompt"
            type="text"
            value={docPrompt}
            onChange={(e) => setDocPrompt(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label htmlFor="docFile">Upload PDF, DOCX, XLSX, PPTX, or TXT</label>
          <input
            id="docFile"
            type="file"
            accept=".pdf,.docx,.xlsx,.pptx,.txt,application/pdf"
            onChange={(e) => void handleDocUpload(e)}
          />
        </div>
        {docLoading && <div className="status-banner">Analyzing document...</div>}
        {docError && (
          <div className="status-banner status-banner-danger">
            {docError}
          </div>
        )}
        {docResult && (
          <div className="chat-msg admin-reply" style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
            <div className="chat-meta">Document Analysis</div>
            <div>{docResult}</div>
          </div>
        )}
      </div>

      {/* Semantic Search & Match */}
      <div className="ysx-card" style={{ padding: '1rem' }}>
        <h3 style={{ color: 'var(--heading)', fontWeight: 800, fontSize: '0.98rem', marginBottom: '0.35rem' }}>
          AI Semantic Search &amp; Match ({listings.length} Explorer Listings)
        </h3>
        <form onSubmit={(e) => void runSmartMatch(e)}>
          <div className="form-group">
            <label htmlFor="matchQuery">Describe what you want to buy or rent</label>
            <input
              id="matchQuery"
              type="text"
              value={matchQuery}
              onChange={(e) => setMatchQuery(e.target.value)}
              placeholder="e.g. Spacious family plot near Old GRA under 5 million"
            />
          </div>
          <div className="form-group">
            <label htmlFor="matchImgFile">Optional Reference Photo (Visual Match)</label>
            <input
              id="matchImgFile"
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) {
                  setMatchImg(null);
                  return;
                }
                const data = await readFileDataUrl(file);
                setMatchImg({ data, mime: file.type || 'image/jpeg' });
              }}
            />
          </div>
          <button
            type="submit"
            className="btn btn-navy btn-sm"
            disabled={matchLoading || (!matchQuery.trim() && !matchImg)}
          >
            {matchLoading ? 'Matching...' : 'Find Best Listing Matches'}
          </button>
        </form>
        {matchError && (
          <div className="status-banner status-banner-danger">
            {matchError}
          </div>
        )}
        {matches.length > 0 && (
          <div style={{ marginTop: '0.65rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {matches.map(({ listing, score }) => (
              <div
                key={listing.id}
                className="chat-msg"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}
              >
                <div>
                  <strong style={{ color: 'var(--heading)' }}>{listing.title}</strong> ({listing.price})
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    {listing.location} &bull; Relevance: {(score * 100).toFixed(1)}%
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-orange btn-sm"
                  onClick={() => onSelectListing(listing.id)}
                >
                  Open
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
