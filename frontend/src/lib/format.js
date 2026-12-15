/**
 * Format integer Swedish öre into SEK string (e.g. 4500 -> "45,00 kr" in sv, "45.00 SEK" in en).
 */
export function formatSek(priceOre, locale = 'sv') {
  const sek = (Number(priceOre || 0) / 100).toFixed(2);
  if (locale === 'sv') {
    return `${sek.replace('.', ',')} kr`;
  }
  return `${sek} SEK`;
}

export function formatVatLabel(vatRateBps, locale = 'sv') {
  const pct = Math.round(Number(vatRateBps || 1200) / 100);
  return locale === 'sv' ? `${pct}% moms` : `${pct}% VAT`;
}

export function sekInputToOre(sekInput) {
  const normalized = String(sekInput).replace(',', '.').trim();
  const num = Number.parseFloat(normalized);
  if (Number.isNaN(num) || num < 0) return 0;
  return Math.round(num * 100);
}

export function oreToSekInput(priceOre) {
  return (Number(priceOre || 0) / 100).toFixed(2);
}

export function formatDateIso(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

export function formatTimeSlot(value) {
  if (!value) return '';
  const str = String(value);
  if (str.includes('T')) {
    return str.slice(11, 16);
  }
  return str.slice(0, 5);
}

export function safeExternalUrl(url) {
  if (!url) return null;
  const trimmed = String(url).trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return null;
}
