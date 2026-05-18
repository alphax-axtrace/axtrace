"use client";
import { useMemo,useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type { JobSlot } from "@/components/scheduler/types";
import type { QuickLoadShift } from "@/components/scheduler/quickload/types";
import { getQuickLoadShiftColorClass } from "@/components/scheduler/quickload/quickLoadShiftColorConfig";
import type { RuntimeWorkerWeek } from "@/lib/scheduler/runtime/runtimeTypes";
import {
  getSlotResponseState,
  getString,
  isOffSlot,
  isSchoolSlot,
} from "@/lib/scheduler/runtime/runtimeUtils";
import {
  RUNTIME_STATUS_CONFIG,
  normalizeRuntimeStatus,
} from "./runtimeStatusConfig";

type Props={
  workers:RuntimeWorkerWeek[];
  startDate:string;
  selectedOutlets:string[];
};

type DayInfo={
  dateKey:string;
  dayLabel:string;
  dateLabel:string;
  isToday:boolean;
};

const DAY_NAMES=["SUN","MON","TUE","WED","THU","FRI","SAT"] as const;
const gridColumns="72px repeat(7,minmax(0,1fr))";

function parseDateLocal(value:string):Date|null{
  if(!value)return null;
  const parts=value.split("-").map(Number);
  if(parts.length!==3)return null;
  const[year,month,day]=parts;
  if(!year||!month||!day)return null;
  return new Date(year,month-1,day);
}

function toDateKey(date:Date):string{
  const year=date.getFullYear();
  const month=String(date.getMonth()+1).padStart(2,"0");
  const day=String(date.getDate()).padStart(2,"0");
  return `${year}-${month}-${day}`;
}

function buildDays(startDate:string):DayInfo[]{
  const start=parseDateLocal(startDate)??new Date();
  const todayKey=toDateKey(new Date());

  return Array.from({length:7}).map((_,index)=>{
    const date=new Date(start);
    date.setDate(start.getDate()+index);
    const dateKey=toDateKey(date);

    return{
      dateKey,
      dayLabel:DAY_NAMES[date.getDay()]??"",
      dateLabel:String(date.getDate()),
      isToday:dateKey===todayKey,
    };
  });
}

function getSlotDate(slot:JobSlot):string{
  const record=slot as unknown as Record<string,unknown>;
  return(
    getString(record["date"])||
    getString(record["schedule_date"])||
    getString(record["shift_date"])||
    getString(record["slot_date"])||
    ""
  ).trim();
}

function getSlotStart(slot:JobSlot):string{
  const record=slot as unknown as Record<string,unknown>;
  return getString(record["start"]).trim();
}

function getSlotEnd(slot:JobSlot):string{
  const record=slot as unknown as Record<string,unknown>;
  return getString(record["end"]).trim();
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

function getShortOutletLabel(slot:JobSlot):string{
  if(isOffSlot(slot))return"OFF";
  if(isSchoolSlot(slot))return"School";
  return compactOutlet(getSlotLabel(slot)).slice(0,18);
}

function getTimeLabel(slot:JobSlot):string{
  if(isOffSlot(slot)||isSchoolSlot(slot))return"";
  const start=getSlotStart(slot);
  const end=getSlotEnd(slot);
  if(!start||!end)return"";
  return`${start.slice(0,5)}-${end.slice(0,5)}`;
}

function toQuickLoadShift(slot:JobSlot):QuickLoadShift{
  const label=getSlotLabel(slot);
  return{
    id:slot.id,
    date:getSlotDate(slot),
    shift:label,
    outletId:label,
    outletName:label,
    outletShortCode:label,
    start:getSlotStart(slot),
    end:getSlotEnd(slot),
    workerId:"",
    workerName:"",
    status:getSlotLabel(slot).toUpperCase().includes("STANDBY")
    ?"standby"
    :"",
    durationHours:0,
    isOff:isOffSlot(slot),
    isClosed:getSlotLabel(slot).toUpperCase().includes("STANDBY"),
  };
}

function getSlotTone(slot:JobSlot|null):string{
  if(!slot)return"bg-slate-50 text-slate-400";
  return getQuickLoadShiftColorClass(toQuickLoadShift(slot));
}
function getWorkerTypeLabelKey(
  worker:RuntimeWorkerWeek["worker"]
):string{

const raw=(
  getString(
    (worker as unknown as Record<string,unknown>)["type"]
  )||
  getString(
    (worker as unknown as Record<string,unknown>)["worker_type"]
  )||
  getString(
    (worker as unknown as Record<string,unknown>)["employment_type"]
  )||
  getString(
    (worker as unknown as Record<string,unknown>)["planning_label"]
  )||
  ""
)
  .trim()
  .toLowerCase();

  if(raw.includes("float")){
    return "scheduler.runtime.workerType.floater";
  }

if(raw==="pt" || raw.includes("part")){
  return "scheduler.runtime.workerType.partTime";
}

  if(raw.includes("permit")||raw.includes("wp")){
    return "scheduler.runtime.workerType.workPermit";
  }

  if(raw.includes("relief")){
    return "scheduler.runtime.workerType.relief";
  }

  return "scheduler.runtime.workerType.fullTime";
}
function getVisibleWorkers(workers:RuntimeWorkerWeek[],selectedOutlets:string[]):RuntimeWorkerWeek[]{
  if(selectedOutlets.length===0)return workers;

  return workers.filter((worker)=>
    worker.slots.some((slot)=>
      !isOffSlot(slot)&&
      !isSchoolSlot(slot)&&
      selectedOutlets.includes(getSlotLabel(slot))
    )
  );
}

function getSlotsForDay(slots:JobSlot[],dateKey:string,selectedOutlets:string[]):JobSlot[]{
  return slots
    .filter((slot)=>getSlotDate(slot)===dateKey)
    .filter((slot)=>{
      if(selectedOutlets.length===0)return true;
      if(isOffSlot(slot)||isSchoolSlot(slot))return true;
      return selectedOutlets.includes(getSlotLabel(slot));
    })
    .sort((a,b)=>{
      const aOff=isOffSlot(a)?1:0;
      const bOff=isOffSlot(b)?1:0;
      if(aOff!==bOff)return aOff-bOff;
      return getSlotStart(a).localeCompare(getSlotStart(b));
    });
}

export default function RuntimeWorkerWeekMatrix({
  workers,
  startDate,
  selectedOutlets,
}:Props){
  const{t}=useI18n();
  const[selectedSlot,setSelectedSlot]=useState<JobSlot|null>(null);

  const days=useMemo(()=>buildDays(startDate),[startDate]);

  const visibleWorkers=useMemo(
    ()=>getVisibleWorkers(workers,selectedOutlets),
    [workers,selectedOutlets]
  );

  return(
    <div className="px-1.5 py-1.5">
      {selectedSlot?(
        <div className="mb-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-sm">
          <div className="line-clamp-2 font-bold leading-tight text-slate-900">
            {getSlotLabel(selectedSlot)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {getSlotDate(selectedSlot)}
            {getTimeLabel(selectedSlot)?` • ${getTimeLabel(selectedSlot)}`:""}
          </div>
        </div>
      ):null}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="w-full">
<div
className="
  sticky top-0 z-20
  grid
  border-b border-slate-200
  bg-slate-50
"
  style={{gridTemplateColumns:gridColumns}}
>
            <div className="sticky left-0 z-30 bg-slate-50 px-0.5 py-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">
              {t("scheduler.quickload.worker")}
            </div>

            {days.map((day)=>(
              <div key={day.dateKey} className="px-0.5 py-2 text-center">
                <div className={["text-[9px] font-bold",day.isToday?"text-emerald-700":"text-slate-500"].join(" ")}>
                  {day.dayLabel}
                </div>
                <div className={["text-[9px]",day.isToday?"font-bold text-emerald-700":"text-slate-400"].join(" ")}>
                  {day.dateLabel}
                </div>
              </div>
            ))}
          </div>

          {visibleWorkers.map((worker)=>(
            <div
              key={worker.worker.id}
              className="grid border-b border-slate-100 last:border-b-0"
              style={{gridTemplateColumns:gridColumns}}
            >
<div className="sticky left-0 z-10 bg-white px-0.5 py-1">
  <div className="flex min-h-[48px] flex-col justify-start">
    <span
      className="
        inline-flex
        w-fit
        rounded-md
        bg-slate-100
        px-1
        py-[1px]
        text-[7px]
        font-bold
        uppercase
        leading-none
        tracking-wide
        text-slate-600
      "
    >
      {t(getWorkerTypeLabelKey(worker.worker))}
    </span>

    <div className="mt-1 line-clamp-2 break-words text-[10px] font-extrabold leading-tight text-slate-900">
      {worker.worker.name||worker.worker.id}
    </div>

    <div className="mt-0.5 text-[10px] leading-none text-slate-500">
      {worker.totalHours.toFixed(0)}h
    </div>
  </div>
</div>

              {days.map((day)=>{
                const daySlots=getSlotsForDay(worker.slots,day.dateKey,selectedOutlets);

                return(
                  <div
                    key={`${worker.worker.id}-${day.dateKey}`}
                    className={["min-h-[54px] border-l border-slate-100 p-0.5",day.isToday?"bg-emerald-50/40":"bg-white"].join(" ")}
                  >
                    {daySlots.length===0?(
                      <div className="flex h-full min-h-[50px] items-center justify-center rounded-md bg-slate-50 text-[10px] text-slate-400">
                        -
                      </div>
                    ):(
                      <div className="space-y-0.5">
                        {daySlots.slice(0,2).map((slot,index)=>{
                          const slotRecord =
  slot as unknown as Record<string, unknown>;
  console.log("[runtime-mobile-status]", {
    slotId: slot.id,
    display_state: slotRecord["display_state"],
    dispatch_display_state: slotRecord["dispatch_display_state"],
    runtime_state: slotRecord["runtime_state"],
    runtime_status: slotRecord["runtime_status"],
    response_status: slotRecord["response_status"],
    status: slotRecord["status"],
  });

const responseState = getSlotResponseState(slot);

const runtimeStatus =
  normalizeRuntimeStatus(
    responseState ||
      slotRecord["display_state"] ||
      slotRecord["runtime_status"] ||
      slotRecord["response_status"] ||
      ""
  );

const runtimeTheme =
  runtimeStatus
    ? RUNTIME_STATUS_CONFIG[runtimeStatus]
    : null;
    return (
                          <button
                            key={`${worker.worker.id}-${day.dateKey}-${slot.id}-${index}`}
                            type="button"
                            onClick={()=>setSelectedSlot(slot)}
className={[
  "block min-h-[48px] w-full rounded-md px-0.5 py-1 text-center text-[8px] font-medium leading-tight",
  getSlotTone(slot),
  runtimeTheme?.borderClass || "",
  selectedSlot?.id===slot.id?"ring-2 ring-slate-900":"",
].join(" ")}
                            title={`${getSlotLabel(slot)} ${getTimeLabel(slot)}`.trim()}
                          >
                            <div className="line-clamp-2 whitespace-pre-line break-words">
                              {getShortOutletLabel(slot)}
                            </div>
                            {getTimeLabel(slot)?(
                              <div className="mt-0.5 truncate text-[7px]">
                                {getTimeLabel(slot)}
                              </div>
                            ):null}
{runtimeTheme ? (
  <div
    className={[
      "mt-0.5 rounded px-[2px] py-[1px]",
      "text-[7px] font-bold uppercase leading-none",
      runtimeTheme.footerClass,
    ].join(" ")}
  >
    {runtimeTheme.shortLabel}
  </div>
) : null}
                          </button>
    );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}

          {visibleWorkers.length===0?(
            <div className="p-5 text-center text-sm text-slate-500">
              {t("scheduler.runtime.noWorkersFound")}
            </div>
          ):null}
        </div>
      </div>
    </div>
  );
}