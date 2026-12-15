import { useRef } from 'react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { Download } from 'lucide-react';
import { useLocale } from '../../context/LocaleContext.jsx';

export function TableQrCard({ cafe, table = null }) {
  const { locale } = useLocale();
  const svgWrapperRef = useRef(null);
  const canvasWrapperRef = useRef(null);

  const baseUrl = cafe.customDomain
    ? `https://${cafe.customDomain}`
    : `${window.location.origin}/${cafe.slug}`;

  const menuUrl = table
    ? `${baseUrl}/menu?table=${encodeURIComponent(table.tableNumber)}&t=${table.qrToken}`
    : `${baseUrl}/menu`;

  const fileStem = `${cafe.slug}-${table ? `table-${table.tableNumber}` : 'menu'}-qr`;

  const handleDownloadSvg = () => {
    const svgEl = svgWrapperRef.current?.querySelector('svg');
    if (!svgEl) return;
    const blob = new Blob([svgEl.outerHTML], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileStem}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    const canvasEl = canvasWrapperRef.current?.querySelector('canvas');
    if (!canvasEl) return;
    const url = canvasEl.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileStem}.png`;
    link.click();
  };

  return (
    <div className="print-only-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col items-center gap-3.5">
      <div ref={svgWrapperRef} className="p-3 bg-white rounded-xl border border-slate-200">
        <QRCodeSVG
          value={menuUrl}
          size={180}
          level="H"
          fgColor={cafe.primaryColor || '#1F2937'}
          includeMargin
        />
      </div>

      {/* High-resolution hidden canvas for crisp PNG print export */}
      <div ref={canvasWrapperRef} className="hidden" aria-hidden="true">
        <QRCodeCanvas
          value={menuUrl}
          size={800}
          level="H"
          fgColor={cafe.primaryColor || '#1F2937'}
          includeMargin
        />
      </div>

      <div className="text-center space-y-1">
        <p className="font-semibold text-slate-900">
          {table
            ? `${locale === 'sv' ? 'Bord' : 'Table'} ${table.tableNumber}`
            : `${cafe.name} — ${locale === 'sv' ? 'Meny' : 'Menu'}`}
        </p>
        {table?.label && <p className="text-xs text-slate-500">{table.label}</p>}
        {table && (
          <p className="text-[11px] text-slate-500">
            {table.capacity} seats · {table.isActive === false ? 'Inactive' : 'Active'}
          </p>
        )}
        <p className="text-[11px] text-slate-400 break-all max-w-[230px]">{menuUrl}</p>
      </div>

      <div className="no-print grid grid-cols-2 gap-2 w-full">
        <button
          type="button"
          onClick={handleDownloadSvg}
          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90"
          style={{ backgroundColor: cafe.primaryColor || '#1F2937' }}
        >
          <Download className="h-3.5 w-3.5" />
          SVG
        </button>
        <button
          type="button"
          onClick={handleDownloadPng}
          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
        >
          <Download className="h-3.5 w-3.5" />
          PNG
        </button>
      </div>
    </div>
  );
}
