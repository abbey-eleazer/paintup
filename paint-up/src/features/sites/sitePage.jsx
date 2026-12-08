import { useState } from "react";
import { useNavigate } from "react-router";
import { useLiveQuery } from "dexie-react-hooks";
import db from "../../db/db";

export const SitePage = () => {
  const navigate = useNavigate();

  // Reactive list of sites from IndexedDB (newest first)
  const sites = useLiveQuery(
    () => db.sites.orderBy("createdAt").reverse().toArray(),
    []
  );

  // Slide-up Add Site form state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [clientName, setClientName] = useState("");
  const [siteName, setSiteName] = useState("");
  const [location, setLocation] = useState("");

  // Active Site Detail View state
  const [selectedSiteId, setSelectedSiteId] = useState(null);
  const [jobSpecDraft, setJobSpecDraft] = useState("");
  const [saveNotice, setSaveNotice] = useState("");

  const activeSite = sites?.find((s) => s.siteId === selectedSiteId) || null;

  const handleCreateSite = async (e) => {
    e.preventDefault();
    if (!siteName.trim()) return;

    await db.sites.add({
      siteId: crypto.randomUUID(),
      clientName: clientName.trim() || "Walk-in Client",
      siteName: siteName.trim(),
      location: location.trim() || "Accra",
      status: "in_progress",
      jobSpecification: "",
      createdAt: new Date().toISOString(),
      syncStatus: "pending",
    });

    setClientName("");
    setSiteName("");
    setLocation("");
    setIsAddOpen(false);
  };

  const handleToggleStatus = async (e, site) => {
    e.stopPropagation();
    const nextStatus =
      site.status === "in_progress" ? "completed" : "in_progress";
    await db.sites.update(site.siteId, {
      status: nextStatus,
      syncStatus: "pending",
    });
  };

  const handleDeleteSite = async (e, siteId) => {
    e.stopPropagation();
    await db.transaction(
      "rw",
      db.sites,
      db.inventoryItems,
      db.attendance,
      db.tasks,
      async () => {
        await db.inventoryItems.where("siteId").equals(siteId).delete();
        await db.attendance.where("siteId").equals(siteId).delete();
        await db.tasks.where("siteId").equals(siteId).delete();
        await db.sites.delete(siteId);
      }
    );

    if (selectedSiteId === siteId) {
      setSelectedSiteId(null);
    }
  };

  const handleOpenSiteDetail = (site) => {
    setSelectedSiteId(site.siteId);
    setJobSpecDraft(site.jobSpecification || "");
    setSaveNotice("");
  };

  const handleSaveJobSpec = async () => {
    if (!activeSite) return;
    await db.sites.update(activeSite.siteId, {
      jobSpecification: jobSpecDraft,
      syncStatus: "pending",
    });
    setSaveNotice("Job specification saved offline!");
    setTimeout(() => setSaveNotice(""), 2500);
  };

  // ==========================================
  // VIEW 2: SITE DETAIL & JOB SPECIFICATION
  // ==========================================
  if (activeSite) {
    return (
      <div className="space-y-4 pb-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSelectedSiteId(null)}
            className="text-xs font-bold text-gray-700 underline"
          >
            ← Back to My Sites
          </button>
          <button
            type="button"
            onClick={(e) => handleToggleStatus(e, activeSite)}
            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
              activeSite.status === "completed"
                ? "bg-green-100 text-green-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {activeSite.status === "completed" ? "Completed" : "In Progress"}
          </button>
        </div>

        {/* Site Header Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <h1 className="text-lg font-extrabold text-gray-900">
            {activeSite.siteName}
          </h1>
          <div className="mt-1.5 space-y-0.5 text-xs text-gray-600">
            <p>
              <span className="font-bold text-gray-800">Client:</span>{" "}
              {activeSite.clientName}
            </p>
            <p>
              <span className="font-bold text-gray-800">Location:</span>{" "}
              {activeSite.location}
            </p>
          </div>

          <div className="mt-4 flex gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/estimate")}
              className="min-h-11 flex-1 rounded-full bg-orange-500 text-xs font-bold text-gray-900 shadow-sm"
            >
              Estimate
            </button>
            <button
              type="button"
              onClick={() => navigate("/inventory")}
              className="min-h-11 flex-1 rounded-full border border-gray-300 bg-gray-50 text-xs font-bold text-gray-800"
            >
              Inventory
            </button>
          </div>
        </div>

        {/* Job Specification & Color Notes Card */}
        <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <label className="block text-sm font-extrabold text-gray-900">
            Job Specification &amp; Description
          </label>
          <textarea
            rows={6}
            placeholder="Record room color codes, primer coats, POP areas, or client instructions (e.g., Living Room: Coral Silk White, Bedrooms: Cream)..."
            value={jobSpecDraft}
            onChange={(e) => setJobSpecDraft(e.target.value)}
            className="w-full rounded-xl border border-gray-300 p-3 text-sm text-gray-800 focus:border-orange-500 focus:outline-none"
          />

          {saveNotice && (
            <p className="text-center text-xs font-bold text-green-700">
              {saveNotice}
            </p>
          )}

          <button
            type="button"
            onClick={handleSaveJobSpec}
            className="min-h-12 w-full rounded-full bg-orange-500 font-bold text-gray-900 shadow-sm"
          >
            Save
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 1: MY SITES LIST + SLIDE-UP ADD FORM
  // ==========================================
  return (
    <>
      <div className="w-sm px-3 space-y-4 pb-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-gray-900">My Sites</h1>
          <span className="text-xs font-semibold text-gray-500">
            {sites?.length || 0} sites
          </span>
        </div>

        {!sites || sites.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
            <p className="text-sm font-bold text-gray-800">
              No active sites yet
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Add your first painting site to track paint buckets, attendance,
              and job color specs.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sites.map((site) => (
              <div
                key={site.siteId}
                onClick={() => handleOpenSiteDetail(site)}
                className="flex cursor-pointer items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-orange-400"
              >
                <div className="space-y-0.5 pr-2 text-sm">
                  <p className="text-xs font-semibold text-gray-500">
                    Client Name: {site.clientName}
                  </p>
                  <p className="font-extrabold text-gray-900">
                    Site Name: {site.siteName}
                  </p>
                  <p className="text-xs text-gray-600">
                    Location: {site.location}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <button
                    type="button"
                    onClick={(e) => handleToggleStatus(e, site)}
                    className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                      site.status === "completed"
                        ? "bg-green-100 text-green-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {site.status === "completed" ? "Completed" : "In Progress"}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleDeleteSite(e, site.siteId)}
                    className="min-h-9 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-600 hover:bg-red-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="min-h-12 w-full rounded-full bg-orange-500 font-bold text-gray-900 shadow-sm"
        >
          + Add New Site
        </button>

        {/* Slide-Up Add New Site Bottom Sheet */}
        {isAddOpen && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50">
            <div className="flex-1" onClick={() => setIsAddOpen(false)} />
            <form
              onSubmit={handleCreateSite}
              className="mx-auto w-full max-w-md space-y-3 rounded-t-3xl bg-white p-5 shadow-2xl"
            >
              <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-gray-300" />
              <h2 className="text-base font-extrabold text-gray-900">
                Add New Site
              </h2>

              <input
                type="text"
                placeholder="Client Name (e.g., Mr. Mensah)"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
              />
              <input
                type="text"
                required
                placeholder="Site Name (e.g., 3 Bedroom Apartment)"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
              />
              <input
                type="text"
                placeholder="Location (e.g., East Legon, Accra)"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="h-11 w-full rounded-xl border border-gray-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
              />
              <div className="flex gap-2">
                {/* <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="min-h-12 flex-1 rounded-full border border-gray-300 bg-white font-bold text-gray-800"
                >
                  Cancel
                </button> */}
                <button
                  type="submit"
                  disabled={!siteName.trim()}
                  className="min-h-12 flex-1 rounded-full bg-orange-500 font-bold text-gray-900 shadow-sm disabled:opacity-50"
                >
                  Add Site
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </>
  );
};
