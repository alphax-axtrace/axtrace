import { OutletFormModal } from "./OutletFormModal";
import { fetchOutlets, upsertOutlet } from "./outletMdmClient";
import type { OutletLocationRecord } from "./outletMdmTypes";
import type { MdmEntityConfig, MdmRecordStatus } from "../core/types";

type Props = {
  tenantId: string;
  t: (key: string) => string;
};

function safe(value?: string): string {
  return value && value.trim() ? value : "—";
}

function buildRequirement(item: OutletLocationRecord): string[] {
  return [
    ...(item.required_skills ?? []),
    ...(item.raw_requirement_notes ?? []),
  ].filter((v): v is string => typeof v === "string" && v.trim().length > 0);
}

export function createOutletMdmConfig({
  tenantId,
  t,
}: Props): MdmEntityConfig<OutletLocationRecord> {
  return {
    title: t("scheduler.masterData.outlets.title"),

    recordsLoadedLabel: (count) =>
      `${count} outlets loaded`,

    createButtonLabel: t("scheduler.masterData.outlets.addOutlet"),
    searchPlaceholder: t("scheduler.masterData.outlets.searchPlaceholder"),

    tableLabels: {
      primary: "Outlet",
      address: "Address",
      operating: "Operating",
      requirement: "Requirement",
      status: "Status",
      actions: "Actions",
    },

    columns: [
      {
        key: "name",
        label: "Outlet",
        sortable: true,
        render: (item) =>
          safe(item.location_label || item.location_id),
        getSortValue: (item) =>
          item.location_label || item.location_id,
      },
      {
        key: "id",
        label: "Outlet ID",
        sortable: true,
        render: (item) => safe(item.location_id),
        getSortValue: (item) => item.location_id,
      },
      {
        key: "address",
        label: "Address",
        sortable: true,
        render: (item) => safe(item.address),
        getSortValue: (item) => item.address || "",
      },
      {
        key: "start",
        label: "Start",
        sortable: true,
        render: (item) => safe(item.operating_start_time),
        getSortValue: (item) => item.operating_start_time || "",
      },
      {
        key: "end",
        label: "End",
        sortable: true,
        render: (item) => safe(item.operating_end_time),
        getSortValue: (item) => item.operating_end_time || "",
      },

      // ✅ FIXED (1 → MANY)
      {
        key: "requirement",
        label: "Requirement",
        sortable: true,
        render: (item) => {
          const list = buildRequirement(item);
          return list.length ? list.slice(0, 2).join(", ") : "—";
        },
        getSortValue: (item) =>
          buildRequirement(item).join(" "),
      },

      {
        key: "gender",
        label: "Gender",
        sortable: true,
        render: (item) => safe(item.gender_requirement || undefined),
        getSortValue: (item) => item.gender_requirement || "",
      },
      {
        key: "status",
        label: "Status",
        sortable: true,
        render: (item) => item.record_status,
        getSortValue: (item) => item.record_status,
      },
    ],

    fetchItems: () => fetchOutlets(tenantId),

    saveItem: async (item) => {
      await upsertOutlet(item);
    },

    toggleItemStatus: async (item, nextStatus) => {
      await upsertOutlet({
        ...item,
        record_status: nextStatus,
      });
    },

    getItemId: (item) => item.location_id,

    // ✅ FIXED SEARCH
    getSearchText: (item) =>
      [
        item.location_label,
        item.location_id,
        item.address,
        item.gender_requirement,
        ...(item.required_skills ?? []),
        ...(item.raw_requirement_notes ?? []),
      ]
        .filter(Boolean)
        .join(" "),

    toListItem: (item) => ({
      id: item.location_id,

      title: item.location_label || item.location_id,

      subtitle: [
        item.location_id,
        item.country_code,
        item.time_zone,
      ]
        .filter(Boolean)
        .join(" · "),

      address: item.address,

      operating:
        item.operating_start_time && item.operating_end_time
          ? `${item.operating_start_time}-${item.operating_end_time}`
          : "",

      // ✅ ARRAY (IMPORTANT)
      requirement: buildRequirement(item),

      status: item.record_status,
    }),

    // ✅ FIX: missing comma before this
    renderModal: ({ open, mode, item, onClose, onSave }) => (
      <OutletFormModal
        key={`${mode}-${item?.location_id ?? "new"}`}
        open={open}
        mode={mode}
        outlet={item}
        onClose={onClose}
        onSave={onSave}
      />
    ),
  };
}