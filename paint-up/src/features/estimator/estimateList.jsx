import { Link } from "react-router";
import { Tabs } from "../../components/tabs";

export const EstimateList = () => {
  return (
    <>
      <div className="max-w-sm h-full flex flex-col justify-between py-3 px-3 text-sm">
        <div>
          <h2 className="text-2xl font-semibold ">My Estimates</h2>
          <main className="h-145"></main>
        </div>
        <div>
          <Link to="/new-estimate">
            <Tabs title="New Estimate" />
          </Link>
        </div>
      </div>
    </>
  );
};
