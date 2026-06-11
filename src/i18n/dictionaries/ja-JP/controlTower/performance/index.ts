// ja-JP/controlTower/performance/index.ts
import core from "./core";
import kpi from "./kpi";
import table from "./table";
import trace from "./trace";

const controlTowerPerformance = {
  performance: {
    ...core,
    ...kpi,
    ...table,
    ...trace,
  },
};

export default controlTowerPerformance;
