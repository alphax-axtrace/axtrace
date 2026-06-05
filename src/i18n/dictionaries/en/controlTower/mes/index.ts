import controlTowerMesCore from "./core";
import controlTowerMesFreshness from "./freshness";
import controlTowerMesKpi from "./kpi";
import controlTowerMesActions from "./actions";
import controlTowerMesTable from "./table";
import controlTowerMesTrace from "./trace";
import controlTowerMesExecutive from "./executive";

const controlTowerMes = {
  ...controlTowerMesCore,
  ...controlTowerMesFreshness,
  ...controlTowerMesKpi,
  ...controlTowerMesActions,
  ...controlTowerMesTable,
  ...controlTowerMesTrace,
  ...controlTowerMesExecutive,
};

export default controlTowerMes;