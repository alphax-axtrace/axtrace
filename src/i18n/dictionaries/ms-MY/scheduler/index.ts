import legacy from "./legacy";
import shell from "./shell";
import common from "./common";
import workflow from "./workflow";
import navigation from "./navigation";
import header from "./header";
import boardUI from "./boardUI";
import filters from "./filters";
import pagination from "./pagination";
import actions from "./actions";
import status from "./status";
import tooltips from "./tooltips";
import toast from "./toast";
import audit from "./audit";
import errors from "./errors";
import days from "./days";
import week from "./week";
import mini from "./mini";
import miniDetail from "./miniDetail";
import quickAdd from "./quickAdd";
import runtime from "./runtime";
import shiftAction from "./shiftAction";
import quickload from "./quickload";
import adminSummary from "./adminSummary";
import admin from "./admin";
import datePicker from "./datePicker";
import demo from "./demo";
import workspace from "./workspace";
import masterData from "./masterData";
import mdm from "./mdm";

const scheduler = {
  ...legacy,
  ...shell,

  common,
  workflow,
  navigation,
  header,
  boardUI,
  filters,
  pagination,
  actions,
  status,
  tooltips,
  toast,
  audit,
  errors,
  days,
  week,
  mini,
  miniDetail,
  quickAdd,
  runtime,
  shiftAction,
  quickload,
  adminSummary,
  admin,
  datePicker,
  demo,
  workspace,
  masterData,
  mdm,
};

export default scheduler;