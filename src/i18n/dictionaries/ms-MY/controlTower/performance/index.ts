// ms-MY/controlTower/performance/index.ts
import core from "./core";
import kpi from "./kpi";
import table from "./table";
import trace from "./trace";
import validationGuide from "./validationGuide";

const controlTowerPerformance = {
  performance: {
    ...core,
    ...kpi,
    ...table,
    ...trace,
    ...validationGuide,
  },
};

export default controlTowerPerformance;