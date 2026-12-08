import { NavBar } from "./components/navBar";
import { NetworkBadge } from "./components/networkBadge";
import { Routes, Route } from "react-router";
import { EstimatePage } from "./features/estimator/estimatePage";
// import { Sites } from "./features/sites/sitePage";
// import { Inventory } from "./features/inventory/inventoryPage";
import { SitePage } from "./features/sites/sitePage";
import { InventoryPage } from "./features/inventory/inventoryPage1";
import { Team } from "./features/team";
// import { EstimateList } from "./features/estimator/estimateList";

function App() {
  return (
    <>
      <div className="max-w-md mx-auto min-h-screen py-4 flex flex-col items-center justify-between  ">
        <NetworkBadge />
        <div className="flex-1 w-full flex-col gap-4 ">
          <Routes>
            {/* <Route path="/estimates" element={<EstimateList />} /> */}
            <Route path="/estimates" element={<EstimatePage />} />
            <Route path="/site" element={<SitePage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/teams" element={<Team />} />
          </Routes>
        </div>
        <NavBar />
      </div>
    </>
  );
}

export default App;
