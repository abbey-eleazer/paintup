export function formatGhanaPhone(rawPhone) {
  if (!rawPhone) return "";
  const digits = String(rawPhone).replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return `233${digits.slice(1)}`;
  }
  if (digits.startsWith("233") && digits.length === 12) {
    return digits;
  }
  return "";
}

export function buildWhatsAppQuoteUrl(estimate = {}, items = []) {
  const safeItems = Array.isArray(items) ? items : [];

  const itemLines = safeItems
    .map(
      (item, index) =>
        `${index + 1}. ${item.materialName} (${item.quantity} x Ghc ${Number(
          item.unitPriceGhs || 0
        ).toFixed(2)}) = Ghc ${Number(item.lineTotalGhs || 0).toFixed(2)}`
    )
    .join("\n");

  const message = [
    `*PAINTUP MATERIAL & LABOR ESTIMATE*`,
    estimate.clientName ? `Client: ${estimate.clientName}` : null,
    estimate.clientLocation ? `Location: ${estimate.clientLocation}` : null,
    ``,
    `*Materials:*`,
    itemLines || "No material items listed",
    ``,
    `Sub-Total: Ghc ${Number(estimate.subTotalGhs || 0).toFixed(2)}`,
    `Transportation: Ghc ${Number(estimate.transportGhs || 0).toFixed(2)}`,
    `Workmanship: Ghc ${Number(estimate.workmanshipGhs || 0).toFixed(2)}`,
    `*GRAND TOTAL: Ghc ${Number(estimate.totalCostGhs || 0).toFixed(2)}*`,
    ``,
    `Generated via PaintUp`,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const formattedPhone = formatGhanaPhone(estimate.clientPhone);
  const encodedText = encodeURIComponent(message);

  return formattedPhone
    ? `https://wa.me/${formattedPhone}?text=${encodedText}`
    : `https://wa.me/{encodedText}`;
}
