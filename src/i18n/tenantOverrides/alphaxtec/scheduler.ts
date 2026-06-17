import type {
  TenantLanguageOverrideRegistry,
  TenantOverrideMap,
} from "../../tenantOverrides";

type MasterDataOverrideText = {
  tabsWorkers: string;
  tabsOutlets: string;
  tabsRequirements: string;

  outletsTitle: string;
  outletsAddOutlet: string;
  outletsSearchPlaceholder: string;

  requirementsTitle: string;

  workersTitle: string;
  workersAddWorker: string;
  workersRecordsTitle: string;

  workersColumnsWorkerName: string;
  workersColumnsWorkerId: string;
  workersColumnsEmploymentType: string;
  workersColumnsPreferredLocation: string;

  workersFiltersPreferredLocation: string;
};

function buildMasterDataOverride(
  text: MasterDataOverrideText,
): TenantOverrideMap {
  return {
    scheduler: {
      masterData: {
        tabs: {
          workers: text.tabsWorkers,
          outlets: text.tabsOutlets,
          requirements: text.tabsRequirements,
        },

        outlets: {
          title: text.outletsTitle,
          addOutlet: text.outletsAddOutlet,
          searchPlaceholder: text.outletsSearchPlaceholder,
        },

        requirements: {
          title: text.requirementsTitle,
        },

        workers: {
          title: text.workersTitle,
          addWorker: text.workersAddWorker,

          records: {
            title: text.workersRecordsTitle,
          },

          columns: {
            workerName: text.workersColumnsWorkerName,
            workerId: text.workersColumnsWorkerId,
            employmentType: text.workersColumnsEmploymentType,
            preferredLocation: text.workersColumnsPreferredLocation,
          },

          filters: {
            preferredLocation: text.workersFiltersPreferredLocation,
          },
        },
      },
    },
  };
}

const alphaxtecSchedulerOverrides: TenantLanguageOverrideRegistry = {
  en: buildMasterDataOverride({
    tabsWorkers: "Resources",
    tabsOutlets: "Projects",
    tabsRequirements: "Project Requirements",

    outletsTitle: "Project Master",
    outletsAddOutlet: "+ Add Project",
    outletsSearchPlaceholder: "Search project name or ID...",

    requirementsTitle: "Project Requirements",

    workersTitle: "Resources",
    workersAddWorker: "+ Add Resource",
    workersRecordsTitle: "Resource Records",

    workersColumnsWorkerName: "Resource Name",
    workersColumnsWorkerId: "Resource ID",
    workersColumnsEmploymentType: "Resource Type",
    workersColumnsPreferredLocation: "Preferred Project",

    workersFiltersPreferredLocation: "Preferred Project",
  }),

  "zh-CN": buildMasterDataOverride({
    tabsWorkers: "资源",
    tabsOutlets: "项目",
    tabsRequirements: "项目需求",

    outletsTitle: "项目主数据",
    outletsAddOutlet: "+ 添加项目",
    outletsSearchPlaceholder: "按项目名称或 ID 搜索...",

    requirementsTitle: "项目需求",

    workersTitle: "资源",
    workersAddWorker: "+ 添加资源",
    workersRecordsTitle: "资源记录",

    workersColumnsWorkerName: "资源名称",
    workersColumnsWorkerId: "资源 ID",
    workersColumnsEmploymentType: "资源类型",
    workersColumnsPreferredLocation: "首选项目",

    workersFiltersPreferredLocation: "首选项目",
  }),

  "ms-MY": buildMasterDataOverride({
    tabsWorkers: "Sumber",
    tabsOutlets: "Projek",
    tabsRequirements: "Keperluan Projek",

    outletsTitle: "Induk Projek",
    outletsAddOutlet: "+ Tambah Projek",
    outletsSearchPlaceholder: "Cari nama projek atau ID...",

    requirementsTitle: "Keperluan Projek",

    workersTitle: "Sumber",
    workersAddWorker: "+ Tambah Sumber",
    workersRecordsTitle: "Rekod Sumber",

    workersColumnsWorkerName: "Nama Sumber",
    workersColumnsWorkerId: "ID Sumber",
    workersColumnsEmploymentType: "Jenis Sumber",
    workersColumnsPreferredLocation: "Projek Pilihan",

    workersFiltersPreferredLocation: "Projek Pilihan",
  }),

  "th-TH": buildMasterDataOverride({
    tabsWorkers: "ทรัพยากร",
    tabsOutlets: "โครงการ",
    tabsRequirements: "ข้อกำหนดโครงการ",

    outletsTitle: "ข้อมูลหลักโครงการ",
    outletsAddOutlet: "+ เพิ่มโครงการ",
    outletsSearchPlaceholder: "ค้นหาชื่อโครงการหรือ ID...",

    requirementsTitle: "ข้อกำหนดโครงการ",

    workersTitle: "ทรัพยากร",
    workersAddWorker: "+ เพิ่มทรัพยากร",
    workersRecordsTitle: "บันทึกทรัพยากร",

    workersColumnsWorkerName: "ชื่อทรัพยากร",
    workersColumnsWorkerId: "ID ทรัพยากร",
    workersColumnsEmploymentType: "ประเภททรัพยากร",
    workersColumnsPreferredLocation: "โครงการที่ต้องการ",

    workersFiltersPreferredLocation: "โครงการที่ต้องการ",
  }),

  "ja-JP": buildMasterDataOverride({
    tabsWorkers: "リソース",
    tabsOutlets: "プロジェクト",
    tabsRequirements: "プロジェクト要件",

    outletsTitle: "プロジェクトマスター",
    outletsAddOutlet: "+ プロジェクト追加",
    outletsSearchPlaceholder: "プロジェクト名または ID で検索...",

    requirementsTitle: "プロジェクト要件",

    workersTitle: "リソース",
    workersAddWorker: "+ リソース追加",
    workersRecordsTitle: "リソース記録",

    workersColumnsWorkerName: "リソース名",
    workersColumnsWorkerId: "リソース ID",
    workersColumnsEmploymentType: "リソース種別",
    workersColumnsPreferredLocation: "希望プロジェクト",

    workersFiltersPreferredLocation: "希望プロジェクト",
  }),
};

export default alphaxtecSchedulerOverrides;
