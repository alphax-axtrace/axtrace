import { OutletFormModal } from "./OutletFormModal";
import { fetchOutlets, upsertOutlet } from "./outletMdmClient";
import type { OutletLocationRecord } from "./outletMdmTypes";
import type { MdmEntityConfig } from "../core/types";

type Props = {
  tenantId: string;
  t: (key: string) => string;
};

function safe(value?: string): string {
  return value && value.trim() ? value : "—";
}

function buildOperating(item: OutletLocationRecord): string[] {
  if (item.coverage_requirements?.length) {
    return item.coverage_requirements
      .filter((row) => row.record_status === "ACTIVE")
      .map(
        (row) =>
          `${row.operating_start_time} → ${row.operating_end_time} / ${row.operating_days.join(", ")}`,
      );
  }

  if (item.operating_start_time && item.operating_end_time) {
    return [`${item.operating_start_time} → ${item.operating_end_time}`];
  }

  return [];
}

function buildRequirement(item: OutletLocationRecord): string[] {
  if (item.coverage_requirements?.length) {
    return item.coverage_requirements
      .filter((row) => row.record_status === "ACTIVE")
      .map((row) =>
        [row.required_skill, row.required_workers, row.gender_requirement]
          .filter(Boolean)
          .join(" / "),
      )
      .filter(Boolean);
  }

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
      t("scheduler.masterData.outlets.recordsLoaded").replace(
        "{{count}}",
        String(count),
      ),
    createButtonLabel: t("scheduler.masterData.outlets.addOutlet"),
    searchPlaceholder: t("scheduler.masterData.outlets.searchPlaceholder"),

    tableLabels: {
      primary: t("scheduler.masterData.outlets.table.outlet"),
      address: t("scheduler.masterData.outlets.table.address"),
      operating: t("scheduler.masterData.outlets.table.operating"),
      requirement: t("scheduler.masterData.outlets.table.requirement"),
      status: t("scheduler.masterData.outlets.table.status"),
      actions: t("scheduler.masterData.outlets.table.actions"),
    },
    columns: [
      {
        key: "name",
        label: t("scheduler.masterData.outlets.table.outlet"),
        sortable: true,
        render: (item) => safe(item.location_label || item.location_id),
        getSortValue: (item) => item.location_label || item.location_id,
      },
      {
        key: "id",
        label: t("scheduler.masterData.outlets.table.outletId"),
        sortable: true,
        render: (item) => safe(item.location_id),
        getSortValue: (item) => item.location_id,
      },
      {
        key: "address",
        label: t("scheduler.masterData.outlets.table.address"),
        sortable: true,
        render: (item) => safe(item.address),
        getSortValue: (item) => item.address || "",
      },
      {
        key: "operating",
        label: t("scheduler.masterData.outlets.table.operating"),
        sortable: true,
        render: (item) => {
          const rows = buildOperating(item);
          return rows.length ? rows.slice(0, 3).join("\n") : "—";
        },
        getSortValue: (item) => buildOperating(item).join(" "),
      },
      {
        key: "requirement",
        label: t("scheduler.masterData.outlets.table.requirement"),
        sortable: true,
        render: (item) => {
          const rows = buildRequirement(item);
          return rows.length ? rows.slice(0, 3).join("\n") : "—";
        },
        getSortValue: (item) => buildRequirement(item).join(" "),
      },
      {
        key: "status",
        label: t("scheduler.masterData.outlets.table.status"),
        sortable: true,
        render: (item) => item.record_status,
        getSortValue: (item) => item.record_status,
      },
    ],

    fetchItems: () => fetchOutlets(tenantId),

    saveItem: async (item) => {
      await upsertOutlet(tenantId, item);
    },

    toggleItemStatus: async (item, nextStatus) => {
      await upsertOutlet(tenantId, {
        ...item,
        record_status: nextStatus,
      });
    },

    getItemId: (item) => item.location_id,

    getSearchText: (item) =>
      [
        item.location_label,
        item.location_id,
        item.address,
        item.gender_requirement,
        ...(item.required_skills ?? []),
        ...(item.raw_requirement_notes ?? []),
        ...(item.coverage_requirements ?? []).flatMap((row) => [
          row.coverage_id,
          row.operating_start_time,
          row.operating_end_time,
          ...row.operating_days,
          row.required_skill,
          row.required_workers,
          row.gender_requirement,
        ]),
      ]
        .filter(Boolean)
        .join(" "),

    toListItem: (item) => ({
      id: item.location_id,
      title: item.location_label || item.location_id,
      subtitle: [item.location_id, item.country_code, item.time_zone]
        .filter(Boolean)
        .join(" · "),
      address: item.address,
      operating: buildOperating(item).join("\n"),
      requirement: buildRequirement(item),
      status: item.record_status,
    }),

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
