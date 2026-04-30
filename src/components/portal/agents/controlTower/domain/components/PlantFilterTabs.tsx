export type PlantFilter = "all" | "ATS" | "AOT";

type Props = {
  value: PlantFilter;
  onChange: (value: PlantFilter) => void;
  t: (key: string) => string;
};

export function PlantFilterTabs({ value, onChange, t }: Props) {
  const tabs: PlantFilter[] = ["all", "ATS", "AOT"];

  return (
    <div className="flex rounded-full border border-slate-200 bg-white p-1 text-[11px] shadow-sm">
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          onClick={() => onChange(tab)}
          className={`rounded-full px-3 py-1 font-semibold transition ${
            value === tab
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-500 hover:bg-slate-50"
          }`}
        >
          {tab === "all"
            ? t("controlTower.plantFilterAll")
            : tab === "ATS"
              ? t("controlTower.plantFilterATS")
              : t("controlTower.plantFilterAOT")}
        </button>
      ))}
    </div>
  );
}