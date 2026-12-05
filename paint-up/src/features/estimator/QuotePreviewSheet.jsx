import { useRef, useState } from "react";
import { toBlob } from "html-to-image";

export default function QuotePreviewSheet({
  estimate,
  items = [],
  isReadOnly = false,
  onRemoveItem,
  onBack,
  onSave,
}) {
  const receiptRef = useRef(null);
  const [isExporting, setIsExporting] = useState(false);
  const [shareNotice, setShareNotice] = useState("");

  const handleShareImage = async () => {
    if (!receiptRef.current) return;

    try {
      setIsExporting(true);
      setShareNotice("");

      // Auto-save to IndexedDB first if this is a brand-new unsaved quote
      if (!isReadOnly && onSave) {
        await onSave(false);
      }

      // Wait one animation frame so trash icons hide before snapshot
      await new Promise((resolve) => requestAnimationFrame(resolve));

      const blob = await toBlob(receiptRef.current, {
        pixelRatio: 2,
        backgroundColor: "#f9fafb",
      });

      if (!blob) {
        throw new Error("Failed to generate quote image.");
      }

      const safeClient = (estimate.clientName || "Client")
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, "_");
      const fileName = `PaintUp-Quote-${safeClient}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      // Mobile PWA: Open native share sheet (WhatsApp, etc.)
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `PaintUp Quote - ${estimate.clientName || "Client"}`,
        });
      } else {
        // Desktop Laptop Fallback: Download PNG automatically
        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(downloadUrl);

        setShareNotice(
          "Quote image downloaded! Attach it directly in WhatsApp."
        );
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Error sharing quote snapshot:", error);
        setShareNotice("Could not generate image. Please try again.");
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-4 pb-6">
      {/* =====================================================
          CAPTURED RECEIPT AREA (Everything inside receiptRef)
         ===================================================== */}
      <div ref={receiptRef} className="space-y-3 rounded-2xl bg-gray-50 p-3">
        {/* Branded Receipt Header */}
        <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-gray-900 px-4 py-3 text-white shadow-sm">
          <div>
            <p className="text-base font-extrabold tracking-tight text-yellow-400">
              PaintUp
            </p>
            <p className="text-xs text-gray-300">
              Material &amp; Workmanship Estimate
            </p>
          </div>
          <span className="rounded-full bg-yellow-400 px-3 py-1 text-xs font-extrabold text-gray-900">
            GHS
          </span>
        </div>

        {/* Client Summary Card */}
        <div className="rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
          <div className="space-y-1 text-sm text-gray-700">
            <p>
              <span className="font-semibold text-gray-900">
                Client&apos;s Name:
              </span>{" "}
              {estimate.clientName || "Walk-in Client"}
            </p>
            <p>
              <span className="font-semibold text-gray-900">Contact:</span>{" "}
              {estimate.clientPhone || "N/A"}
            </p>
            <p>
              <span className="font-semibold text-gray-900">
                Site Location:
              </span>{" "}
              {estimate.clientLocation || "N/A"}
            </p>
          </div>
        </div>

        {/* Itemized Materials Table */}
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="grid grid-cols-12 bg-gray-300 px-3 py-2.5 text-xs font-bold uppercase text-gray-700">
            <div className="col-span-5">Item</div>
            <div className="col-span-2 text-center">Qty</div>
            <div className="col-span-2 text-right">Price</div>
            <div className="col-span-3 text-right">Amount</div>
          </div>

          {items.length === 0 ? (
            <p className="p-4 text-center text-sm text-gray-500">
              No material items added.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {items.map((item) => (
                <div
                  key={item.estimateItemId}
                  className="grid grid-cols-12 even:bg-gray-50 items-center px-3 py-2.5 text-sm text-gray-800"
                >
                  <div className="col-span-5 truncate pr-1 font-medium">
                    {item.materialName}
                  </div>
                  <div className="col-span-2 text-center">{item.quantity}</div>
                  <div className="col-span-2 text-right">
                    {Number(item.unitPriceGhs).toLocaleString()}
                  </div>
                  <div className="col-span-3 flex items-center justify-end gap-1.5 font-semibold">
                    <span>{Number(item.lineTotalGhs).toLocaleString()}</span>
                    {!isReadOnly && !isExporting && onRemoveItem && (
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.estimateItemId)}
                        aria-label={`Remove ${item.materialName}`}
                        className="rounded-lg p-1 text-red-500 hover:bg-red-50"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Totals Breakdown Card */}
        <div className="space-y-2 rounded-xl border border-gray-200 bg-white p-4 text-sm shadow-sm">
          <div className="flex justify-between text-gray-600">
            <span>Sub-Total Ghc:</span>
            <span className="font-semibold text-gray-900">
              {Number(estimate.subTotalGhs).toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Transportation Ghc:</span>
            <span className="font-semibold text-gray-900">
              {Number(estimate.transportGhs).toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Workmanship Ghc:</span>
            <span className="font-semibold text-gray-900">
              {Number(estimate.workmanshipGhs).toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between border-t border-gray-200 pt-2.5 text-base font-extrabold text-gray-900">
            <span>Grand Total Ghc:</span>
            <span className="text-orange-600">
              {Number(estimate.totalCostGhs).toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Desktop Download / Share Feedback Banner */}
      {shareNotice && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-center text-xs font-bold text-green-800">
          {shareNotice}
        </div>
      )}

      {/* =====================================================
          THUMB-ZONE ACTION BUTTONS (Excluded from Snapshot)
         ===================================================== */}
      <div className="w-sm px-4 justify-between flex pt-1">
        <button
          type="button"
          onClick={onBack}
          disabled={isExporting}
          className="min-h-12 w-28 rounded-full border border-gray-300 bg-white font-bold text-gray-800 shadow-sm active:scale-98 disabled:opacity-50"
        >
          Back
        </button>

        {!isReadOnly && onSave && (
          <button
            type="button"
            onClick={() => onSave(true)}
            disabled={isExporting}
            className="min-h-12 w-28 rounded-full bg-gray-900 font-bold text-white shadow-sm active:scale-98 disabled:opacity-50"
          >
            Save
          </button>
        )}

        <button
          type="button"
          onClick={handleShareImage}
          disabled={isExporting}
          className="min-h-12 w-28 rounded-full bg-green-600 font-bold text-white shadow-sm active:scale-98 disabled:opacity-50"
        >
          {isExporting ? "Generating..." : "Share"}
        </button>
      </div>
    </div>
  );
}
