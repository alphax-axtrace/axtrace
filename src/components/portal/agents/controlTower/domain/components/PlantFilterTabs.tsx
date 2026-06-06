export type PlantFilter = string;

type PlantOption = {
  value: string;
  label: string;
};

type Props = {
  value: PlantFilter;
  onChange: (value: PlantFilter) => void;
  t: (key: string) => string;
  plants?: PlantOption[];
};

const DEFAULT_PLANTS: PlantOption[] = [
  {
    value: "all",
    label: "All",
  },
  {
    value: "ATS",
    label: "ATS",
  },
  {
    value: "AOT",
    label: "AOT",
  },
];

export function PlantFilterTabs({
  value,
  onChange,
  t,
  plants = DEFAULT_PLANTS,
}: Props) {
  return (
    <div className="flex rounded-full border border-slate-200 bg-white p-1 text-[11px] shadow-sm">
      {plants.map((plant) => (
        <button
          key={plant.value}
          type="button"
          onClick={() => onChange(plant.value)}
          className={`rounded-full px-3 py-1 font-semibold transition ${
            value === plant.value
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-500 hover:bg-slate-50"
          }`}
        >
          {plant.value === "all"
            ? t("controlTower.plantFilterAll")
            : plant.label}
        </button>
      ))}
    </div>
  );
}