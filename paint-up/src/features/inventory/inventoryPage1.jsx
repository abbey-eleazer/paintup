import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useLiveQuery } from "dexie-react-hooks";
import db from "../../db/db";

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "paint", label: "Paint" },
  { id: "leftover", label: "Leftover" },
  { id: "tool", label: "Tools" },
];

export const InventoryPage = () => {
  const navigate = useNavigate();

  // Fetch all sites for the Site Selector Menu
  const sites = useLiveQuery(
    () => db.sites.orderBy("createdAt").reverse().toArray(),
    []
  );

  // Active site & filter state
  const [selectedSiteId, setSelectedSiteId] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");

  // Slide-up Add Inventory form state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("paint");
  const [unitSize, setUnitSize] = useState("");
  const [quantityRemaining, setQuantityRemaining] = useState("");

  // Auto-select the first active site when sites load
  useEffect(() => {
    if (!selectedSiteId && sites && sites.length > 0) {
      const inProgressSite = sites.find((s) => s.status === "in_progress");
      setSelectedSiteId((inProgressSite || sites[0]).siteId);
    }
  }, [sites, selectedSiteId]);

  // Reactive relational query: fetch inventory items for the selected site
  const inventoryItems = useLiveQuery(
    () =>
      selectedSiteId
        ? db.inventoryItems.where("siteId").equals(selectedSiteId).toArray()
        : [],
    [selectedSiteId]
  );

  // Filter items by selected category tab
  const filteredItems = (inventoryItems || []).filter((item) =>
    activeCategory === "all" ? true : item.category === activeCategory
  );

  const handleAddInventory = async (e) => {
    e.preventDefault();
    if (!selectedSiteId || !itemName.trim()) return;

    const initialCount = Math.max(0, Number(quantityRemaining || 0));

    await db.inventoryItems.add({
      inventoryId: crypto.randomUUID(),
      siteId: selectedSiteId,
      itemName: itemName.trim(),
      category,
      unitSize: unitSize.trim() || "20L",
      quantityTotal: initialCount,
      quantityRemaining: initialCount,
      syncStatus: "pending",
    });

    setItemName("");
    setCategory("paint");
    setUnitSize("");
    setQuantityRemaining("");
    setIsAddOpen(false);
  };

  const handleAdjustCount = async (item, delta) => {
    const nextCount = Math.max(0, Number(item.quantityRemaining || 0) + delta);
    const nextTotal =
      delta > 0
        ? Math.max(Number(item.quantityTotal || 0), nextCount)
        : Number(item.quantityTotal || 0);

    await db.inventoryItems.update(item.inventoryId, {
      quantityRemaining: nextCount,
      quantityTotal: nextTotal,
      syncStatus: "pending",
    });
  };

  const handleDeleteItem = async (inventoryId) => {
    await db.inventoryItems.delete(inventoryId);
  };

  // Empty state if no sites exist yet
  if (sites && sites.length === 0) {
    return (
      <div className="space-y-4 pb-6">
        <h1 className="text-xl font-extrabold text-gray-900">Site Inventory</h1>
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
          <p className="text-sm font-bold text-gray-800">
            No sites created yet
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Create a painting site first so you can track paint buckets,
            leftovers, and tools per location.
          </p>
          <button
            type="button"
            onClick={() => navigate("/site")}
            className="mt-4 min-h-12 w-full rounded-full bg-orange-500 font-bold text-gray-900 shadow-sm"
          >
            Go to My Sites
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="w-sm px-3 space-y-4 pb-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-gray-900">
            Site Inventory
          </h1>
          <span className="text-xs font-semibold text-gray-500">
            {filteredItems.length} items
          </span>
        </div>

        {/* Site Selector Menu */}
        <div className="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm">
          <label className="mb-1 block text-xs font-bold text-gray-600">
            Active Site:
          </label>
          <select
            value={selectedSiteId}
            onChange={(e) => setSelectedSiteId(e.target.value)}
            className="h-11 w-full rounded-xl border border-gray-300 bg-gray-50 px-3 text-sm font-bold text-gray-900 focus:border-orange-500 focus:outline-none"
          >
            {(sites || []).map((site) => (
              <option key={site.siteId} value={site.siteId}>
                {site.siteName} — {site.location}
              </option>
            ))}
          </select>
        </div>

        {/* Category Filter Pills (All | Paint | Leftover | Tools) */}
        <div className="grid grid-cols-4 gap-2">
          {CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`min-h-11 rounded-xl text-xs font-extrabold transition ${
                  isSelected
                    ? "bg-gray-900 text-yellow-400 shadow-sm"
                    : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Inventory Item List with Large - / + Counters */}
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
            <p className="text-sm font-bold text-gray-800">
              No {activeCategory === "all" ? "inventory items" : activeCategory}{" "}
              logged for this site
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Tap below to log incoming 20L buckets, leftover mixes, or ladders.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredItems.map((item) => (
              <div
                key={item.inventoryId}
                className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm"
              >
                <div className="min-w-0 flex-1 pr-2">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-extrabold text-gray-900">
                      {item.itemName}
                    </p>
                    <span className="shrink-0 rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-700">
                      {item.unitSize}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-gray-500">
                    <span className="capitalize">{item.category}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.inventoryId)}
                      className="font-semibold text-red-500 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {/* Thumb-Friendly - / Count / + Controls */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAdjustCount(item, -1)}
                    disabled={item.quantityRemaining <= 0}
                    aria-label={`Decrease ${item.itemName}`}
                    className="flex h-12 w-12 items-center justify-center rounded-xl border border-gray-300 bg-gray-100 text-xl font-extrabold text-gray-900 active:scale-95 disabled:opacity-40"
                  >
                    −
                  </button>

                  <div className="min-w-11 text-center">
                    <span
                      className={`text-lg font-extrabold ${
                        item.quantityRemaining === 0
                          ? "text-red-600"
                          : "text-gray-900"
                      }`}
                    >
                      {item.quantityRemaining}
                    </span>
                    <p className="text-[10px] font-semibold uppercase text-gray-400">
                      Left
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAdjustCount(item, 1)}
                    aria-label={`Increase ${item.itemName}`}
                    className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500 text-xl font-extrabold text-gray-900 shadow-sm active:scale-95"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Thumb-Zone Add Inventory Button */}
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="min-h-12 w-full rounded-full bg-orange-500 font-bold text-gray-900 shadow-sm"
        >
          + Add Inventory
        </button>

        {/* Slide-Up Add Inventory Bottom Sheet */}
        {isAddOpen && (
          <div className="fixed inset-0 z-60 flex flex-col justify-end bg-black/50">
            <div className="flex-1" onClick={() => setIsAddOpen(false)} />
            <form
              onSubmit={handleAddInventory}
              className="mx-auto w-full max-w-md space-y-3 rounded-t-3xl bg-white p-5 pb-8 shadow-2xl"
            >
              <h2 className="font-semibold">Add Site Inventory</h2>
              {/* Category Selector */}
              {[
                { id: "paint", label: "Paint" },
                { id: "leftover", label: "Leftover" },
                { id: "tool", label: "Tools" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategory(opt.id)}
                  className={`min-h-10 w-24 mx-2 rounded-xl text-xs font-extrabold ${
                    category === opt.id
                      ? "bg-yellow-400 text-gray-900"
                      : "border border-gray-200 bg-gray-50 text-gray-700"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              <input
                type="text"
                required
                placeholder="Item Name (e.g., Coral Emulsion White)"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
              />
              <input
                type="text"
                placeholder="Size / Unit (e.g., 20L, 4L, pcs)"
                value={unitSize}
                onChange={(e) => setUnitSize(e.target.value)}
                className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
              />
              <input
                type="number"
                inputMode="numeric"
                min="0"
                required
                placeholder="Remaining Count (e.g., 5)"
                value={quantityRemaining}
                onChange={(e) => setQuantityRemaining(e.target.value)}
                className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
              />
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="min-h-12 flex-1 rounded-full border border-gray-300 bg-white font-bold text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!itemName.trim()}
                  className="min-h-12 flex-1 rounded-full bg-orange-500 font-bold text-gray-900 shadow-sm disabled:opacity-50"
                >
                  Add Inventory
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </>
  );
};
