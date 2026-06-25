import controlTowerHeader from "./header";
import controlTowerHqDemo from "./hqDemo";
import controlTowerMes from "./mes";
import controlTowerOee from "./oee";
import controlTowerMvp2 from "./mvp2";
import controlTowerValidationGuide from "./validationGuide";
import controlTowerPerformance from "./performance";
import controlTowerAvailability from "./availability";
import controlTowerValidationQueue from "./validationQueue";

const controlTower = {
  ...controlTowerHeader,
  ...controlTowerHqDemo,
  ...controlTowerMes,
  ...controlTowerOee,
  ...controlTowerMvp2,
  ...controlTowerValidationGuide,
  ...controlTowerPerformance,
  ...controlTowerAvailability,
  ...controlTowerValidationQueue,
};

export default controlTower;
