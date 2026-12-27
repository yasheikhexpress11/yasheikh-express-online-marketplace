import React, { useEffect, useState } from 'react';
import { Pencil, Pin, Trash2, Upload, Video } from 'lucide-react';
import { Listing } from '../types/marketplace.ts';
import { isSafeHttpUrl } from '../lib/video.ts';

const EDIT_CATEGORIES = [
  'Land',
  'Houses for Sale',
  'Houses for Rent',
  'Vehicles',
  'Electronics / Mobile',
  'Clothes / Fashion',
  'Food',
  'Apparel & Accessories',
  'Home Appliances',
  'Computer & Office',
  'Home Improvement',
  'Home & Garden',
  'Sports & Entertainment',
  'Office & School Supplies',
];

async function compressPhoto(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl.slice(0, 118000));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const out = canvas.toDataURL('image/jpeg', 0.72);
      resolve(out.length <= 118000 ? out : canvas.toDataURL('image/jpeg', 0.45));
    };
    img.onerror = () => resolve(dataUrl.slice(0, 118000));
    img.src = dataUrl;
  });
}

export function EditListingModal({
  listing,
  areaPresets,
  onClose,
  onSave,
}: {
  listing: Listing | null;
  areaPresets: Array<{ id: string; label: string; lat: number; lng: number }>;
  onClose: () => void;
  onSave: (
    id: string,
    updates: Partial<Listing>
  ) => Promise<boolean>;
}) {
  const [category, setCategory] = useState('Land');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [location, setLocation] = useState('');
  const [mapAreaId, setMapAreaId] = useState('');
  const [brand, setBrand] = useState('');
  const [sizesText, setSizesText] = useState('');
  const [colorsText, setColorsText] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [featured, setFeatured] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!listing) return;
    setCategory(listing.category || 'Land');
    setTitle(listing.title || '');
    setPrice(listing.price || '');
    setLocation(listing.location || '');
    const matchedArea = areaPresets.find(
      (a) =>
        typeof listing.lat === 'number' &&
        typeof listing.lng === 'number' &&
        Math.abs(a.lat - listing.lat) < 0.002 &&
        Math.abs(a.lng - listing.lng) < 0.002
    );
    setMapAreaId(matchedArea?.id || '');
    setBrand(listing.brand || '');
    setSizesText((listing.sizes || []).join(', '));
    setColorsText((listing.colors || []).join(', '));
    setDescription(listing.description || '');
    setPhotos(listing.photos || []);
    setFeatured(Boolean(listing.featured));
    setVideoUrl(listing.videoUrl || '');
  }, [listing, areaPresets]);

  if (!listing) return null;

  async function handleAddPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || !files.length) return;
    const remaining = Math.max(0, 24 - photos.length);
    const chosen = Array.from(files).slice(0, remaining);
    const compressed: string[] = [];
    for (const file of chosen) {
      compressed.push(await compressPhoto(file));
    }
    setPhotos((prev) => [...prev, ...compressed].slice(0, 24));
    e.target.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!listing || !title.trim() || !price.trim()) return;
    setSaving(true);
    try {
      const area = areaPresets.find((a) => a.id === mapAreaId);
      const sizes = sizesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 16);
      const colors = colorsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 16);
      const cleanVideo = videoUrl.trim();
      const ok = await onSave(listing.id, {
        category,
        title: title.trim(),
        price: price.trim(),
        location: location.trim(),
        description: description.trim(),
        photos,
        featured,
        videoUrl: cleanVideo && isSafeHttpUrl(cleanVideo) ? cleanVideo : '',
        ...(area ? { lat: area.lat, lng: area.lng } : {}),
        ...(category === 'Clothes / Fashion'
          ? { brand: brand.trim(), sizes, colors }
          : {}),
      });
      if (ok) onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editListingModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 680 }}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Pencil size={17} aria-hidden="true" style={{ color: 'var(--orange)' }} />
            <h3 id="editListingModalTitle">Edit Listing</h3>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="editCat">Category</label>
              <select
                id="editCat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {EDIT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="editPrice">Price (₦)</label>
              <input
                id="editPrice"
                type="text"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. ₦4,500,000"
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="editTitle">Title</label>
              <input
                id="editTitle"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="editLoc">Location</label>
              <input
                id="editLoc"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="editAreaPin">Map Pin Area</label>
            <select
              id="editAreaPin"
              value={mapAreaId}
              onChange={(e) => setMapAreaId(e.target.value)}
            >
              <option value="">Keep current map pin</option>
              {areaPresets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          {category === 'Clothes / Fashion' && (
            <div className="grid-3">
              <div className="form-group">
                <label htmlFor="editBrand">Brand</label>
                <input
                  id="editBrand"
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="editSizes">Sizes</label>
                <input
                  id="editSizes"
                  type="text"
                  value={sizesText}
                  onChange={(e) => setSizesText(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="editColors">Colors</label>
                <input
                  id="editColors"
                  type="text"
                  value={colorsText}
                  onChange={(e) => setColorsText(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="editDesc">Description</label>
            <textarea
              id="editDesc"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="editVideoUrl" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <Video size={13} aria-hidden="true" />
                Video Walkthrough URL (Optional)
              </label>
              <input
                id="editVideoUrl"
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://youtube.com/... or .mp4 link"
              />
            </div>
            <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  cursor: 'pointer',
                  padding: '0.5rem 0.65rem',
                  border: '1.5px solid var(--border)',
                  borderRadius: 6,
                  width: '100%',
                  marginBottom: 0,
                }}
              >
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  style={{ width: 'auto' }}
                />
                <Pin size={13} aria-hidden="true" style={{ color: 'var(--orange)' }} />
                <span>Pin as Featured Listing</span>
              </label>
            </div>
          </div>

          <div className="form-group">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="editPhotosInput" className="m-0">
                Photos ({photos.length}/24)
              </label>
              <label
                htmlFor="editPhotosInput"
                className="btn btn-outline btn-sm cursor-pointer"
              >
                <Upload size={13} aria-hidden="true" />
                Add Photos
              </label>
              <input
                id="editPhotosInput"
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => void handleAddPhotos(e)}
              />
            </div>
            {photos.length === 0 ? (
              <div className="text-xs text-[var(--muted)]">
                No photos attached. Click Add Photos to upload images.
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {photos.map((src, idx) => (
                  <div
                    key={`${idx}-${src.slice(-16)}`}
                    className="relative overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-sub)]"
                  >
                    <img
                      src={src}
                      alt={`Listing photo ${idx + 1}`}
                      className="h-20 w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove photo ${idx + 1}`}
                      onClick={() =>
                        setPhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-red-700 text-white shadow"
                    >
                      <Trash2 size={12} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="btn btn-orange"
              style={{ flex: 1, justifyContent: 'center' }}
            >
              {saving ? 'Saving Changes...' : 'Save Listing Changes'}
            </button>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
