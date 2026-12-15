import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import { uploadDirectToCloudinary, validateImageFile } from '../../lib/cloudinary.js';

export function CloudinaryUploadButton({
  slug,
  target = 'menu',
  label = 'Upload Photo',
  onUploaded,
  onError,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      onError?.(validationError);
      return;
    }

    setUploading(true);
    onError?.('');
    try {
      const signData = await apiRequest(`/api/admin/${slug}/media/sign`, {
        method: 'POST',
        body: JSON.stringify({ target }),
      });
      const uploaded = await uploadDirectToCloudinary(file, signData);
      onUploaded?.(uploaded);
    } catch (err) {
      onError?.(
        err.code === 'CLOUDINARY_NOT_CONFIGURED'
          ? 'Cloudinary is not configured in backend .env yet. You can still paste an image URL manually.'
          : err.message || 'Upload failed'
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-60"
      >
        <Upload className="h-3.5 w-3.5" />
        {uploading ? 'Uploading...' : label}
      </button>
    </>
  );
}
