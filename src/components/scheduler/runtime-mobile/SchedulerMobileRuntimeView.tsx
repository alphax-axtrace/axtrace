"use client";
import { useMemo,useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type { JobSlot,SchedulerState } from "@/components/scheduler/types";
import type { RuntimeFilter,RuntimeWorkerWeek } from "@/lib/scheduler/runtime/runtimeTypes";
import { buildRuntimeWorkerWeeks } from "@/lib/scheduler/runtime/runtimeProjection";
import { filterRuntimeWorkers } from "./runtimeMobileUtils";
import RuntimeWorkerWeekMatrix from "./RuntimeWorkerWeekMatrix";
import { getString,isOffSlot,isSchoolSlot } from "@/lib/scheduler/runtime/runtimeUtils";

type Props={state:SchedulerState;slots:JobSlot[]};
type FilterPanel="outlet"|"type"|"workers"|null;

function getWeekStart(state:SchedulerState):string{
  const record=state.week as unknown as Record<string,unknown>;
  return String(record["week_start"]||record["start_date"]||"");
}

function getSlotLabel(slot:JobSlot):string{
  const record=slot as unknown as Record<string,unknown>;
  return(
    getString(record["outlet_name"])||
    getString(record["location_name"])||
    getString(record["outlet_id"])||
    getString(record["location_id"])||
    getString(record["shift"])||
    ""
  ).trim();
}

function compactOutlet(label:string):string{
  return label
    .replace(/^OCD\s*-\s*/i,"")
    .replace(/^IHM\s*-\s*/i,"")
    .replace(/^IFM\s*-\s*/i,"")
    .replace(/\s*-\s*/g," ")
    .replace(/\s+/g," ")
    .trim();
}

function getOutletBrand(label:string):string{
  const normalized=compactOutlet(label).toUpperCase();
  if(normalized.includes("SUKIYA"))return"Sukiya";
  if(normalized.includes("SABOTEN"))return"Saboten";
  if(normalized.includes("KATSUAN"))return"Katsuan";
  if(normalized.includes("CHIN CHIN"))return"Chin Chin";
  if(normalized.includes("KEISUKE"))return"Keisuke";
  if(normalized.includes("KPO"))return"KPO";
  return"Other";
}

function getOutletOptions(workers:RuntimeWorkerWeek[]):string[]{
  const set=new Set<string>();
  for(const worker of workers){
    for(const slot of worker.slots){
      if(!isOffSlot(slot)&&!isSchoolSlot(slot)){
        const label=getSlotLabel(slot);
        if(label)set.add(label);
      }
    }
  }
  return Array.from(set).sort((a,b)=>a.localeCompare(b));
}

export default function SchedulerMobileRuntimeView({state,slots}:Props){
  const{t}=useI18n();
  const[search,setSearch]=useState("");
  const[openPanel,setOpenPanel]=useState<FilterPanel>(null);
  const[selectedTypes,setSelectedTypes]=useState<RuntimeFilter[]>([]);
  const[selectedWorkers,setSelectedWorkers]=useState<string[]>([]);
  const[selectedOutlets,setSelectedOutlets]=useState<string[]>([]);
  const[selectedBrand,setSelectedBrand]=useState("All");

  const runtimeWorkers=useMemo(
    ()=>buildRuntimeWorkerWeeks({workers:state.workers,slots}),
    [state.workers,slots]
  );

  const filteredWorkers=useMemo(()=>{
    const base=filterRuntimeWorkers({
      workers:runtimeWorkers,
      search,
      filters:selectedTypes,
    });

    if(selectedWorkers.length===0)return base;

    return base.filter((worker)=>
      selectedWorkers.includes(worker.worker.id)
    );
  },[runtimeWorkers,search,selectedTypes,selectedWorkers]);

  const weekStart=useMemo(()=>getWeekStart(state),[state]);

  const workerOptions=useMemo(()=>{
    return runtimeWorkers
      .map((worker)=>({
        value:worker.worker.id,
        label:worker.worker.name||worker.worker.id,
      }))
      .sort((a,b)=>a.label.localeCompare(b.label));
  },[runtimeWorkers]);

  const outletOptions=useMemo(()=>getOutletOptions(runtimeWorkers),[runtimeWorkers]);

  const brandOptions=useMemo(()=>{
    return["All",...new Set(outletOptions.map(getOutletBrand))];
  },[outletOptions]);

  const visibleOutletOptions=useMemo(()=>{
    if(selectedBrand==="All")return outletOptions;
    return outletOptions.filter((outlet)=>getOutletBrand(outlet)===selectedBrand);
  },[outletOptions,selectedBrand]);

  const typeOptions:{value:RuntimeFilter;label:string}[]=[
    {value:"pt",label:t("scheduler.runtime.filters.pt")},
    {value:"ft",label:t("scheduler.runtime.filters.ft")},
    {value:"floater",label:t("scheduler.runtime.filters.floater")},
  ];

  function toggleType(value:RuntimeFilter){
    setSelectedTypes((current)=>
      current.includes(value)
        ?current.filter((item)=>item!==value)
        :[...current,value]
    );
  }

  function toggleWorker(value:string){
    setSelectedWorkers((current)=>
      current.includes(value)
        ?current.filter((item)=>item!==value)
        :[...current,value]
    );
  }

  function toggleOutlet(value:string){
    setSelectedOutlets((current)=>
      current.includes(value)
        ?current.filter((item)=>item!==value)
        :[...current,value]
    );
  }

  function clearAll(){
    setSearch("");
    setSelectedTypes([]);
    setSelectedWorkers([]);
    setSelectedOutlets([]);
    setSelectedBrand("All");
    setOpenPanel(null);
  }

  const hasFilter=
    search.trim()||
    selectedTypes.length>0||
    selectedWorkers.length>0||
    selectedOutlets.length>0;

  return(
    <div className="flex min-h-screen flex-col bg-slate-100">
<div
  className="
    sticky top-0 z-30
    border-b border-slate-200
    bg-white/95
    px-2 py-2
    shadow-sm
    backdrop-blur
  "
>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-600">
              {t("scheduler.runtime.liveRuntime")}
            </div>
            <div className="truncate text-base font-extrabold leading-tight text-slate-950">
              {t("scheduler.runtime.title")}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasFilter?(
              <button
                type="button"
                onClick={clearAll}
                className="rounded-full border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600"
              >
                {t("scheduler.runtime.clear")}
              </button>
            ):null}
            <div className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-700">
              {filteredWorkers.length}/{runtimeWorkers.length}
            </div>
          </div>
        </div>

        <div className="mt-2">
          <input
            value={search}
            onChange={(event)=>setSearch(event.target.value)}
            placeholder={t("scheduler.runtime.searchWorker")}
className="
  w-full rounded-2xl
  border border-slate-200
  bg-white
  px-4 py-3
  text-[16px]
  shadow-[0_1px_2px_rgba(15,23,42,0.04)]
  outline-none
  transition
  focus:border-emerald-400
  focus:ring-2
  focus:ring-emerald-100
"
          />
        </div>

        <div className="mt-2 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={()=>setOpenPanel(openPanel==="outlet"?null:"outlet")}
className="
  rounded-2xl
  border border-slate-200
  bg-white
  px-2.5 py-2.5
  text-left
  shadow-[0_1px_2px_rgba(15,23,42,0.04)]
"
          >
            <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
              {t("scheduler.runtime.filterLabels.outlet")}
            </div>
            <div className="mt-1 truncate text-xs font-extrabold text-slate-950">
              {selectedOutlets.length===0?t("scheduler.runtime.filters.all"):`${selectedOutlets.length} ${t("scheduler.runtime.selected")}`}
            </div>
          </button>

          <button
            type="button"
            onClick={()=>setOpenPanel(openPanel==="type"?null:"type")}
className="
  rounded-2xl
  border border-slate-200
  bg-white
  px-2.5 py-2.5
  text-left
  shadow-[0_1px_2px_rgba(15,23,42,0.04)]
"
          >
            <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
              {t("scheduler.runtime.filterLabels.type")}
            </div>
            <div className="mt-1 truncate text-xs font-extrabold text-slate-950">
              {selectedTypes.length===0?t("scheduler.runtime.filters.all"):`${selectedTypes.length} ${t("scheduler.runtime.selected")}`}
            </div>
          </button>

          <button
            type="button"
            onClick={()=>setOpenPanel(openPanel==="workers"?null:"workers")}
className="
  rounded-2xl
  border border-slate-200
  bg-white
  px-2.5 py-2.5
  text-left
  shadow-[0_1px_2px_rgba(15,23,42,0.04)]
"
          >
            <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
              {t("scheduler.runtime.filterLabels.workers")}
            </div>
            <div className="mt-1 truncate text-xs font-extrabold text-slate-950">
              {selectedWorkers.length===0?t("scheduler.runtime.filters.all"):`${selectedWorkers.length} ${t("scheduler.runtime.selected")}`}
            </div>
          </button>
        </div>
{hasFilter?(
  <div className="mt-2 flex gap-1 overflow-x-auto pb-1">
    {selectedTypes.map((type)=>(
      <div
        key={type}
        className="shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700"
      >
        {type.toUpperCase()}
      </div>
    ))}

    {selectedOutlets.slice(0,3).map((outlet)=>(
      <div
        key={outlet}
        className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700"
      >
        {compactOutlet(outlet)}
      </div>
    ))}

    {selectedWorkers.slice(0,3).map((workerId)=>(
      <div
        key={workerId}
        className="shrink-0 rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700"
      >
        {workerOptions.find((item)=>item.value===workerId)?.label||workerId}
      </div>
    ))}
  </div>
):null}
        {openPanel==="outlet"?(
          <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
            <div className="flex gap-1 overflow-x-auto pb-1">
              {brandOptions.map((brand)=>(
                <button
                  key={brand}
                  type="button"
                  onClick={()=>{
                    setSelectedBrand(brand);
                    setSelectedOutlets([]);
                  }}
                  className={[
                    "rounded-full border px-3 py-1 text-[11px] font-bold whitespace-nowrap",
                    selectedBrand===brand
                      ?"border-emerald-500 bg-emerald-500 text-white"
                      :"border-slate-200 bg-white text-slate-700",
                  ].join(" ")}
                >
                  {brand}
                </button>
              ))}
            </div>
            <div className="mt-2 max-h-44 overflow-y-auto">
              {visibleOutletOptions.map((outlet)=>(
                <button
                  key={outlet}
                  type="button"
                  onClick={()=>toggleOutlet(outlet)}
                  className="flex w-full items-center justify-between border-b border-slate-100 px-2 py-2 text-left text-xs font-bold text-slate-800 last:border-b-0"
                >
                  <span className="min-w-0 truncate">{compactOutlet(outlet)}</span>
                  <span className={selectedOutlets.includes(outlet)?"text-emerald-600":"text-slate-300"}>
                    ✓
                  </span>
                </button>
              ))}
            </div>
            {selectedOutlets.length>0?(
              <button
                type="button"
                onClick={()=>setSelectedOutlets([])}
                className="mt-2 w-full rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
              >
                {t("scheduler.runtime.clear")}
              </button>
            ):null}
          </div>
        ):null}

        {openPanel==="type"?(
          <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
            <div className="grid grid-cols-3 gap-2">
              {typeOptions.map((item)=>(
                <button
                  key={item.value}
                  type="button"
                  onClick={()=>toggleType(item.value)}
                  className={[
                    "rounded-xl border px-3 py-2 text-xs font-bold",
                    selectedTypes.includes(item.value)
                      ?"border-emerald-500 bg-emerald-500 text-white"
                      :"border-slate-200 bg-white text-slate-700",
                  ].join(" ")}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {selectedTypes.length>0?(
              <button
                type="button"
                onClick={()=>setSelectedTypes([])}
                className="mt-2 w-full rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
              >
                {t("scheduler.runtime.clear")}
              </button>
            ):null}
          </div>
        ):null}

        {openPanel==="workers"?(
          <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
            <div className="max-h-44 overflow-y-auto">
              {workerOptions
                .filter((worker)=>
                  search.trim()
                    ?worker.label.toLowerCase().includes(search.toLowerCase())
                    :true
                )
                .slice(0,40)
                .map((worker)=>(
                  <button
                    key={worker.value}
                    type="button"
                    onClick={()=>toggleWorker(worker.value)}
                    className="flex w-full items-center justify-between border-b border-slate-100 px-2 py-2 text-left text-xs font-bold text-slate-800 last:border-b-0"
                  >
                    <span className="min-w-0 truncate">{worker.label}</span>
                    <span className={selectedWorkers.includes(worker.value)?"text-emerald-600":"text-slate-300"}>
                      ✓
                    </span>
                  </button>
                ))}
            </div>
            {selectedWorkers.length>0?(
              <button
                type="button"
                onClick={()=>setSelectedWorkers([])}
                className="mt-2 w-full rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
              >
                {t("scheduler.runtime.clear")}
              </button>
            ):null}
          </div>
        ):null}
      </div>

      {filteredWorkers.length===0?(
        <div className="mx-2 mt-2 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
          {t("scheduler.runtime.noWorkersFound")}
        </div>
      ):(
        <RuntimeWorkerWeekMatrix
          workers={filteredWorkers}
          startDate={weekStart}
          selectedOutlets={selectedOutlets}
        />
      )}
    </div>
  );
}