import core from "./core";
import kpi from "./kpi";
import table from "./table";
import trace from "./trace";

const controlTowerAvailability = {
  availability: {
    ...core,
    ...kpi,
    ...table,
    ...trace,
  },
};

export default controlTowerAvailability;
