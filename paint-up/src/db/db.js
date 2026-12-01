import Dexie from "dexie";

export const db = new Dexie("PaintUpDB");

db.version(1).stores({
  sites: "siteId, siteName, status, createdAt, syncStatus",
  workers: "workerId, fullName, isActive, syncStatus",
  attendance:
    "attendanceId, siteId, workerId, &[workerId+date], status, isPaid, syncStatus",
  tasks: "taskId, siteId, workerId, isCompleted, syncStatus",
  inventoryItems: "inventoryId, siteId, itemName, category, syncStatus",
  estimates: "estimateId, siteId, createdAt, syncStatus",
  estimateItems: "estimateItemId, estimateId, materialName",
});

export default db;
