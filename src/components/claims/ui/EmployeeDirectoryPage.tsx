"use client";

import { useEffect, useMemo, useState } from "react";
import {
  listEmployeeDirectory,
  upsertEmployeeDirectory,
  type EmployeeDirectoryItem,
} from "@/components/claims/api";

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

  async function load() {
    setLoading(true);
    setError("");

    try {
      const data = await listEmployeeDirectory();
      setItems(data);
    } catch (e: unknown) {
      const msg =
        e instanceof Error ? e.message : "Failed to load employee directory";
      setError(String(msg));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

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
        e instanceof Error ? e.message : "Failed to save employee directory";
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
          <div className="text-sm font-semibold">Employee Directory Config</div>
          <div className="mt-1 text-xs opacity-70">
            {selectedItem
              ? "Edit selected employee mapping"
              : "Add new employee mapping"}
          </div>
        </div>

        <div className="p-4">
          <form onSubmit={onSubmit} className="space-y-3">
            <div>
              <div className="mb-1 text-[11px] uppercase opacity-60">Phone</div>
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
                Employee ID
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
                Employee Name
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
              <div className="mb-2 text-[11px] uppercase opacity-60">Status</div>
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  disabled={saving}
                />
                Active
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
                New
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: "#2563eb" }}
              >
                {saving ? "Saving..." : selectedItem ? "Update" : "Save"}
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
            <div className="text-sm font-semibold">Employee Listing</div>
            <div className="mt-1 text-xs opacity-70">
              Total {items.length} mapping(s)
            </div>
          </div>

          <div className="text-xs opacity-60">
            Page {page} / {totalPages}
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
                  Phone
                </th>
                <th className="px-4 py-3 text-left font-semibold opacity-70">
                  Employee Name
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
                    Loading...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td
                    colSpan={2}
                    className="px-4 py-10 text-center text-sm opacity-70"
                  >
                    No employee mappings found.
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
            Prev
          </button>

          <div className="text-xs opacity-70">
            Showing {items.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}-
            {Math.min(page * PAGE_SIZE, items.length)} of {items.length}
          </div>

          <button
            type="button"
            className="rounded-lg border px-3 py-1 text-xs disabled:opacity-40"
            style={{ borderColor: "var(--ax-border-active)" }}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}