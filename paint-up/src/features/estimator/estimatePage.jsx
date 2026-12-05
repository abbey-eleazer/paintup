import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import db from "../../db/db";
import QuotePreviewSheet from "./QuotePreviewSheet";


export const EstimatePage = () => {
  // View state: 'list' | 'form' | 'preview' | 'saved-preview'
  const [view, setView] = useState("list");

  // Saved estimates from IndexedDB (sorted newest first)
  const savedEstimates = useLiveQuery(
    () => db.estimates.orderBy("createdAt").reverse().toArray(),
    []
  );

  // Selected saved estimate for viewing past quotes
  const [selectedQuote, setSelectedQuote] = useState(null);
  const [selectedQuoteItems, setSelectedQuoteItems] = useState([]);

  // Bucket A: Quote Header State
  const [clientName, setClientName] = useState("");
  const [clientLocation, setClientLocation] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [transportGhs, setTransportGhs] = useState("");
  const [workmanshipGhs, setWorkmanshipGhs] = useState("");

  // Bucket B: Current Material Item Draft State
  const [materialName, setMaterialName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unitPriceGhs, setUnitPriceGhs] = useState("");

  // Bucket C: Added Line Items Array
  const [items, setItems] = useState([]);

  // Derived Calculations (computed during render)
  const draftLineTotal = Number(quantity || 0) * Number(unitPriceGhs || 0);
  const subTotalGhs = items.reduce((sum, item) => sum + item.lineTotalGhs, 0);
  const grandTotalGhs =
    subTotalGhs + Number(transportGhs || 0) + Number(workmanshipGhs || 0);

  const resetForm = () => {
    setClientName("");
    setClientLocation("");
    setClientPhone("");
    setTransportGhs("");
    setWorkmanshipGhs("");
    setMaterialName("");
    setQuantity("");
    setUnitPriceGhs("");
    setItems([]);
  };

  const handleAddItem = (e) => {
    e.preventDefault();
    if (!materialName.trim() || Number(quantity) <= 0) return;

    const newItem = {
      estimateItemId: crypto.randomUUID(),
      materialName: materialName.trim(),
      quantity: Number(quantity),
      unitPriceGhs: Number(unitPriceGhs || 0),
      lineTotalGhs: draftLineTotal,
    };

    setItems((prev) => [...prev, newItem]);
    setMaterialName("");
    setQuantity("");
    setUnitPriceGhs("");
  };

  const handleRemoveItem = (estimateItemId) => {
    setItems((prev) =>
      prev.filter((item) => item.estimateItemId !== estimateItemId)
    );
  };

  const handleSaveEstimate = async (returnToList = true) => {
    const estimateId = crypto.randomUUID();

    const estimateRecord = {
      estimateId,
      siteId: null,
      clientName: clientName.trim() || "Walk-in Client",
      clientPhone: clientPhone.trim(),
      clientLocation: clientLocation.trim(),
      subTotalGhs,
      transportGhs: Number(transportGhs || 0),
      workmanshipGhs: Number(workmanshipGhs || 0),
      totalCostGhs: grandTotalGhs,
      createdAt: new Date().toISOString(),
      syncStatus: "pending",
    };

    const itemRecords = items.map((item) => ({
      ...item,
      estimateId,
    }));

    await db.transaction("rw", db.estimates, db.estimateItems, async () => {
      await db.estimates.add(estimateRecord);
      if (itemRecords.length > 0) {
        await db.estimateItems.bulkAdd(itemRecords);
      }
    });

    if (returnToList) {
      resetForm();
      setView("list");
    }
  };

  const handleOpenSavedQuote = async (estimate) => {
    const quoteItems = await db.estimateItems
      .where("estimateId")
      .equals(estimate.estimateId)
      .toArray();
    setSelectedQuote(estimate);
    setSelectedQuoteItems(quoteItems);
    setView("saved-preview");
  };

  const handleDeleteSavedQuote = async (e, estimateId) => {
    e.stopPropagation();
    await db.transaction("rw", db.estimates, db.estimateItems, async () => {
      await db.estimateItems.where("estimateId").equals(estimateId).delete();
      await db.estimates.delete(estimateId);
    });
  };

  // VIEW 1: MY ESTIMATES LIST (Entry Screen from V2 Wireframe)
  if (view === "list") {
    return (
      <div className="w-sm px-3 space-y-4 pb-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-gray-900">My Estimates</h1>
          <span className="text-xs font-medium text-gray-500">
            {savedEstimates?.length || 0} saved
          </span>
        </div>

        {!savedEstimates || savedEstimates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-gray-800">
              No estimates saved yet
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Create an instant material &amp; labor quote to share with your
              client on WhatsApp.
            </p>
          </div>
        ) : (
          <div className=" space-y-3">
            {savedEstimates.map((est) => (
              <div
                key={est.estimateId}
                onClick={() => handleOpenSavedQuote(est)}
                className="flex cursor-pointer items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-orange-300"
              >
                <div className="space-y-0.5 text-sm">
                  <p className="font-bold text-gray-900">
                    Client Name: {est.clientName}
                  </p>
                  {est.clientLocation && (
                    <p className="text-xs text-gray-600">
                      Location: {est.clientLocation}
                    </p>
                  )}
                  <p className="pt-1 text-sm font-extrabold text-orange-600">
                    Total: Ghc {Number(est.totalCostGhs).toFixed(2)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => handleDeleteSavedQuote(e, est.estimateId)}
                  className="min-h-[40px] rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-600 hover:bg-red-100"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            resetForm();
            setView("form");
          }}
          className="min-h-[48px] w-full rounded-full bg-orange-500 font-bold text-gray-900 shadow-sm active:scale-98"
        >
          + Add New Estimate
        </button>
      </div>
    );
  }

  // VIEW 2: NEW QUOTE PREVIEW (Editable before saving)
  if (view === "preview") {
    const draftEstimate = {
      clientName,
      clientPhone,
      clientLocation,
      subTotalGhs,
      transportGhs: Number(transportGhs || 0),
      workmanshipGhs: Number(workmanshipGhs || 0),
      totalCostGhs: grandTotalGhs,
    };

    return (
      <QuotePreviewSheet
        estimate={draftEstimate}
        items={items}
        isReadOnly={false}
        onRemoveItem={handleRemoveItem}
        onBack={() => setView("form")}
        onSave={handleSaveEstimate}
      />
    );
  }

  // VIEW 3: SAVED QUOTE PREVIEW (Read-Only from History)
  if (view === "saved-preview" && selectedQuote) {
    return (
      <QuotePreviewSheet
        estimate={selectedQuote}
        items={selectedQuoteItems}
        isReadOnly={true}
        onBack={() => setView("list")}
      />
    );
  }

  // VIEW 4: INSTANT ESTIMATOR FORM
  return (
    <>
      <div className=" mx-auto w-sm space-y-2.5 pb-6">
        <div className="flex items-center justify-between px-3">
          <h1 className="text-lg font-extrabold text-gray-900">New Estimate</h1>
          <button
            type="button"
            onClick={() => setView("list")}
            className="text-xs font-bold text-black bg-orange-400 py-1.5 px-4 rounded-full "
          >
            My Estimates ({savedEstimates?.length || 0})
          </button>
        </div>

        {/* Client Details Card */}
        <div className="space-y-2 rounded-2xl border border-gray-200 bg-white py-3 px-4 mx-2 shadow-sm">
          <h2 className="text-sm font-bold text-gray-800">
            Client&apos;s Details
          </h2>
          <input
            type="text"
            placeholder="Client Name"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
          />
          <input
            type="text"
            placeholder="Client Location (e.g., Nima, Accra)"
            value={clientLocation}
            onChange={(e) => setClientLocation(e.target.value)}
            className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
          />
          <input
            type="tel"
            inputMode="tel"
            placeholder="Client Phone (e.g., 0244123456)"
            value={clientPhone}
            onChange={(e) => setClientPhone(e.target.value)}
            className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
          />
        </div>

        {/* Add Material Items Card */}
        <form
          onSubmit={handleAddItem}
          className="mx-2 space-y-2 rounded-2xl border border-gray-200 bg-white py-3 px-4 shadow-sm"
        >
          <h2 className="text-sm font-bold text-gray-800">Add Items:</h2>
          <input
            type="text"
            placeholder="Item Name (e.g., Coral Emulsion 20L)"
            value={materialName}
            onChange={(e) => setMaterialName(e.target.value)}
            className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
          />

          <div className="">
            <div>
              <div className="w-full flex items-center gap-10">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Material Quantity:
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="any"
                    placeholder="0"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Unit Price Ghc:
                  </label>

                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    placeholder="0.00"
                    value={unitPriceGhs}
                    onChange={(e) => setUnitPriceGhs(e.target.value)}
                    className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-4 py-2 font-bold text-gray-900">
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Total Ghc:
                </label>

                {draftLineTotal.toFixed(2)}
              </div>

              <button
                type="submit"
                disabled={!materialName.trim() || Number(quantity) <= 0}
                className="min-h-[48px] w-full rounded-full bg-orange-500 font-bold text-gray-900 shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50"
              >
                Add Item
              </button>

              {/* Logistics & Labor Fees */}
              <div className="">
                <div className="">
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Transportation Ghc:
                  </label>

                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    placeholder="0.00"
                    value={transportGhs}
                    onChange={(e) => setTransportGhs(e.target.value)}
                    className=" h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div className="">
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Workmanship Ghc:
                  </label>

                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    placeholder="0.00"
                    value={workmanshipGhs}
                    onChange={(e) => setWorkmanshipGhs(e.target.value)}
                    className="h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Preview Action & Live Summary */}
          <button
            type="button"
            onClick={() => setView("preview")}
            disabled={items.length === 0 && grandTotalGhs <= 0}
            className="min-h-12 w-full rounded-full bg-orange-500 font-bold text-gray-900 shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50"
          >
            Preview
          </button>
        </form>
      </div>

      <div className=" mx-5 flex items-center gap-4 rounded-2xl pb-4 -mt-1">
        <div className="w-26 py-1 text-center rounded-xl bg-orange-400 ">
          <p>Items ( {items.length} )</p>
        </div>

        <div className="w-48">
          <p>Grand Total: Ghc {grandTotalGhs.toFixed(2)}</p>
        </div>
      </div>
    </>
  );
};
