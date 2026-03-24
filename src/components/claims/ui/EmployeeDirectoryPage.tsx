"use client";

/* ======================================================================
   src/components/claims/ui/EmployeeDirectoryPage.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-24
   - ✅ I18N PATCH: localize Claims employee directory UI labels
   - ✅ KEEP: existing loading / saving / paging / form logic unchanged
   - ✅ KEEP: existing API calls unchanged
   - ✅ KEEP: existing layout, styles, and handlers unchanged
   - ✅ ADD: fallback-safe translation helper for incremental Claims dictionary rollout
   - ✅ NO BREAK: display-layer patch only
   ====================================================================== */

import { useEffect, useMemo, useState, useCallback } from "react";
import {
  listEmployeeDirectory,
  upsertEmployeeDirectory,
  type EmployeeDirectoryItem,
} from "@/components/claims/api";
import { useI18n } from "@/i18n/LanguageProvider";

const PAGE_SIZE = 5;

function safeStr(v: unknown, d = "—"): string {
  if (v === null || v === undefined) return d;
  const s = String(v).trim();
  return s || d;
}

function truncatePhone(v: unknown): string {
  const s = safeStr(v, "");
  if (!s) return "—";
  if (s.length <= 20) return s;
  return `${s.slice(0, 16)}...${s.slice(-4)}`;
}

export default function EmployeeDirectoryPage() {
  const { t } = useI18n();

const tx = useCallback(
  (key: string, fallback: string): string => {
    const value = t(key);
    return value && value !== key ? value : fallback;
  },
  [t]
);

  const [items, setItems] = useState<EmployeeDirectoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [selectedPhone, setSelectedPhone] = useState("");

  const [phone, setPhone] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [employeeName, setEmployeeName] = useState("");
  const [active, setActive] = useState(true);

  const [page, setPage] = useState(1);

const load = useCallback(async () => {
  setLoading(true);
  setError("");

  try {
    const data = await listEmployeeDirectory();
    setItems(data);
  } catch (e: unknown) {
    const msg =
      e instanceof Error
        ? e.message
        : tx("claims.failedToLoadEmployeeDirectory", "Failed to load employee directory");
    setError(String(msg));
  } finally {
    setLoading(false);
  }
}, [tx]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedItem = useMemo(() => {
    return items.find((x) => x.phone === selectedPhone) ?? null;
  }, [items, selectedPhone]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  }, [items]);

  const pagedItems = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return items.slice(start, start + PAGE_SIZE);
  }, [items, page]);

  useEffect(() => {
    const nextTotalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    if (page > nextTotalPages) {
      setPage(nextTotalPages);
    }
  }, [items, page]);

  function resetForm() {
    setSelectedPhone("");
    setPhone("");
    setEmployeeId("");
    setEmployeeName("");
    setActive(true);
    setError("");
  }

  function loadIntoForm(item: EmployeeDirectoryItem) {
    setSelectedPhone(item.phone);
    setPhone(item.phone);
    setEmployeeId(item.employeeId ?? "");
    setEmployeeName(item.employeeName ?? "");
    setActive(item.active !== false);
    setError("");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    setSaving(true);
    setError("");

    try {
      const saved = await upsertEmployeeDirectory({
        phone,
        employeeId,
        employeeName,
        active,
      });

      await load();
      loadIntoForm(saved);
    } catch (e: unknown) {
      const msg =
        e instanceof Error
          ? e.message
          : tx("claims.failedToSaveEmployeeDirectory", "Failed to save employee directory");
      setError(String(msg));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div
        className="overflow-hidden rounded-2xl border"
        style={{
          borderColor: "var(--ax-border-active)",
          background: "var(--ax-panel)",
        }}
      >
        <div
          className="border-b px-4 py-3"
          style={{ borderColor: "var(--ax-border-active)" }}
        >
          <div className="text-sm font-semibold">
            {tx("claims.employeeDirectoryConfig", "Employee Directory Config")}
          </div>
          <div className="mt-1 text-xs opacity-70">
            {selectedItem
              ? tx("claims.editSelectedEmployeeMapping", "Edit selected employee mapping")
              : tx("claims.addNewEmployeeMapping", "Add new employee mapping")}
          </div>
        </div>

        <div className="p-4">
          <form onSubmit={onSubmit} className="space-y-3">
            <div>
              <div className="mb-1 text-[11px] uppercase opacity-60">
                {tx("claims.phone", "Phone")}
              </div>
              <input
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{
                  borderColor: "var(--ax-border-active)",
                  background: "var(--ax-panel)",
                }}
                placeholder="whatsapp:+6585861022"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={saving}
              />
            </div>

            <div>
              <div className="mb-1 text-[11px] uppercase opacity-60">
                {tx("claims.employeeId", "Employee ID")}
              </div>
              <input
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{
                  borderColor: "var(--ax-border-active)",
                  background: "var(--ax-panel)",
                }}
                placeholder="E001"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                disabled={saving}
              />
            </div>

            <div>
              <div className="mb-1 text-[11px] uppercase opacity-60">
                {tx("claims.employeeName", "Employee Name")}
              </div>
              <input
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{
                  borderColor: "var(--ax-border-active)",
                  background: "var(--ax-panel)",
                }}
                placeholder="Alice Tan"
                value={employeeName}
                onChange={(e) => setEmployeeName(e.target.value)}
                disabled={saving}
              />
            </div>

            <div>
              <div className="mb-2 text-[11px] uppercase opacity-60">
                {tx("claims.status", "Status")}
              </div>
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  disabled={saving}
                />
                {tx("claims.active", "Active")}
              </label>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                className="rounded-xl border px-4 py-2 text-sm font-semibold disabled:opacity-50"
                style={{ borderColor: "var(--ax-border-active)" }}
                onClick={resetForm}
              >
                {tx("claims.new", "New")}
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: "#2563eb" }}
              >
                {saving
                  ? tx("claims.saving", "Saving...")
                  : selectedItem
                  ? tx("claims.update", "Update")
                  : tx("common.save", "Save")}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div
        className="overflow-hidden rounded-2xl border"
        style={{
          borderColor: "var(--ax-border-active)",
          background: "var(--ax-panel)",
        }}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-3"
          style={{ borderColor: "var(--ax-border-active)" }}
        >
          <div>
            <div className="text-sm font-semibold">
              {tx("claims.employeeListing", "Employee Listing")}
            </div>
            <div className="mt-1 text-xs opacity-70">
              {tx("claims.total", "Total")} {items.length} {tx("claims.mappings", "mapping(s)")}
            </div>
          </div>

          <div className="text-xs opacity-60">
            {tx("claims.page", "Page")} {page} / {totalPages}
          </div>
        </div>

        <div className="max-h-[320px] overflow-y-auto">
          <table className="w-full table-fixed text-sm">
            <thead
              className="sticky top-0 text-[11px] uppercase"
              style={{ background: "var(--ax-panel-2)" }}
            >
              <tr>
                <th className="px-4 py-3 text-left font-semibold opacity-70">
                  {tx("claims.phone", "Phone")}
                </th>
                <th className="px-4 py-3 text-left font-semibold opacity-70">
                  {tx("claims.employeeName", "Employee Name")}
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={2}
                    className="px-4 py-10 text-center text-sm opacity-70"
                  >
                    {tx("common.loading", "Loading...")}
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td
                    colSpan={2}
                    className="px-4 py-10 text-center text-sm opacity-70"
                  >
                    {tx("claims.noEmployeeMappingsFound", "No employee mappings found.")}
                  </td>
                </tr>
              ) : (
                pagedItems.map((item) => {
                  const selected = item.phone === selectedPhone;

                  return (
                    <tr
                      key={item.phone}
                      className="cursor-pointer border-t transition-colors hover:bg-black/[0.02]"
                      style={{
                        borderColor: "var(--ax-border-active)",
                        background: selected
                          ? "var(--ax-panel-2)"
                          : "transparent",
                      }}
                      onClick={() => loadIntoForm(item)}
                    >
                      <td
                        className="truncate px-4 py-3 font-mono text-xs"
                        title={safeStr(item.phone)}
                      >
                        {truncatePhone(item.phone)}
                      </td>
                      <td
                        className="truncate px-4 py-3"
                        title={safeStr(item.employeeName)}
                      >
                        {safeStr(item.employeeName)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div
          className="flex items-center justify-between border-t px-3 py-2"
          style={{ borderColor: "var(--ax-border-active)" }}
        >
          <button
            type="button"
            className="rounded-lg border px-3 py-1 text-xs disabled:opacity-40"
            style={{ borderColor: "var(--ax-border-active)" }}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
          >
            {tx("claims.prev", "Prev")}
          </button>

          <div className="text-xs opacity-70">
            {tx("claims.showing", "Showing")}{" "}
            {items.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}-
            {Math.min(page * PAGE_SIZE, items.length)} {tx("claims.of", "of")} {items.length}
          </div>

          <button
            type="button"
            className="rounded-lg border px-3 py-1 text-xs disabled:opacity-40"
            style={{ borderColor: "var(--ax-border-active)" }}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
          >
            {tx("common.next", "Next")}
          </button>
        </div>
      </div>
    </div>
  );
}