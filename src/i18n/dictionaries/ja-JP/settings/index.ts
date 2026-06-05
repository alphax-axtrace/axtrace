import { settingsAccount } from "./account";
import { settingsGeneral } from "./general";
import { settingsSystem } from "./system";

export const settings = {
  ...settingsAccount,
  ...settingsGeneral,
  ...settingsSystem,
};

export default settings;