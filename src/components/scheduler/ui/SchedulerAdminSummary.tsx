"use client";

import { workers, outlets, contract_requirements } from "../demo/schedulerDemoData";

export default function SchedulerAdminSummary() {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border p-4">
        <div className="text-sm font-semibold mb-3">Master Data Summary</div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border p-3">
            <div className="text-xs text-slate-500">Workers</div>
            <div className="text-lg font-semibold mt-1">{workers.length}</div>
          </div>

          <div className="rounded-xl border p-3">
            <div className="text-xs text-slate-500">Outlets</div>
            <div className="text-lg font-semibold mt-1">{outlets.length}</div>
          </div>

          <div className="rounded-xl border p-3">
            <div className="text-xs text-slate-500">Requirements</div>
            <div className="text-lg font-semibold mt-1">{contract_requirements.length}</div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border p-4">
        <div className="text-sm font-semibold mb-3">Workers</div>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Zone</th>
                <th className="py-2 pr-3">Max Hours</th>
              </tr>
            </thead>
            <tbody>
              {workers.map((w) => (
                <tr key={w.id} className="border-b">
                  <td className="py-2 pr-3">{w.id}</td>
                  <td className="py-2 pr-3">{w.name}</td>
                  <td className="py-2 pr-3">{w.type}</td>
                  <td className="py-2 pr-3">{w.home_zone}</td>
                  <td className="py-2 pr-3">{w.max_weekly_hours}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border p-4">
        <div className="text-sm font-semibold mb-3">Outlets</div>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Zone</th>
                <th className="py-2 pr-3">Halal</th>
              </tr>
            </thead>
            <tbody>
              {outlets.map((o) => (
                <tr key={o.id} className="border-b">
                  <td className="py-2 pr-3">{o.id}</td>
                  <td className="py-2 pr-3">{o.name}</td>
                  <td className="py-2 pr-3">{o.zone}</td>
                  <td className="py-2 pr-3">{o.halal_site ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border p-4">
        <div className="text-sm font-semibold mb-3">Contract Requirements</div>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2 pr-3">Outlet</th>
                <th className="py-2 pr-3">DOW</th>
                <th className="py-2 pr-3">Shift</th>
                <th className="py-2 pr-3">Start</th>
                <th className="py-2 pr-3">End</th>
                <th className="py-2 pr-3">Headcount</th>
              </tr>
            </thead>
            <tbody>
              {contract_requirements.map((r, i) => (
                <tr key={`${r.outlet_id}-${r.dow}-${r.shift}-${i}`} className="border-b">
                  <td className="py-2 pr-3">{r.outlet_id}</td>
                  <td className="py-2 pr-3">{r.dow}</td>
                  <td className="py-2 pr-3">{r.shift}</td>
                  <td className="py-2 pr-3">{r.start}</td>
                  <td className="py-2 pr-3">{r.end}</td>
                  <td className="py-2 pr-3">{r.required_headcount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}