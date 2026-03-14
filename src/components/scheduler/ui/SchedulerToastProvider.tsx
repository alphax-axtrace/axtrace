"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerToastProvider.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Workspace-scoped toast notification infrastructure for AxTrace Scheduler.

   This component provides:
   - top-left overlay toast viewport
   - stackable scheduler toasts
   - auto dismiss behavior
   - manual close behavior
   - reusable context hook for workspace actions
   - product-style toast cards with icon + title + message
   - strict typed success / info / warning / error helpers

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-12
   - ✅ ADD: SchedulerToastProvider for workspace-scoped toast notifications
   - ✅ ADD: useSchedulerToast() hook
   - ✅ ADD: typed toast model with success / info / warning / error helpers
   - ✅ ADD: auto dismiss timers with cleanup safety
   - ✅ ADD: manual toast close support
   - ✅ KEEP: strict typing, no any

   2026-03-12
   - ✅ UPDATE: redesign toast cards to colored operational-style alerts
   - ✅ UPDATE: align toast viewport position closer to original workspace banner area
   - ✅ UPDATE: reduce toast width to compact banner-like presentation
   - ✅ UPDATE: compact card spacing and typography
   - ✅ KEEP: stackable / auto dismiss / manual close behavior unchanged
   - ✅ UPDATE: align toast overlay closer to original workspace banner position
   - ✅ UPDATE: compact toast card spacing for single-line operational feedback
   - ✅ UPDATE: widen compact toast viewport slightly to fit one-line status messages
   ====================================================================== */

import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

type SchedulerToastTone = "success" | "info" | "warning" | "error";

export type SchedulerToastInput = {
    title: string;
    description?: string;
    metaLines?: string[];
    durationMs?: number;
    dismissible?: boolean;
};

type SchedulerToastItem = {
    id: string;
    tone: SchedulerToastTone;
    title: string;
    description?: string;
    metaLines: string[];
    createdAt: number;
    durationMs: number;
    dismissible: boolean;
};

type SchedulerToastContextValue = {
    showToast: (tone: SchedulerToastTone, input: SchedulerToastInput) => string;
    removeToast: (id: string) => void;
    clearToasts: () => void;
    success: (input: SchedulerToastInput) => string;
    info: (input: SchedulerToastInput) => string;
    warning: (input: SchedulerToastInput) => string;
    error: (input: SchedulerToastInput) => string;
};

const DEFAULT_DURATION_MS = 4500;

const SchedulerToastContext = createContext<SchedulerToastContextValue | null>(null);

function buildToastId(): string {
    const randomPart = Math.random().toString(36).slice(2, 10);
    return `scheduler_toast_${Date.now()}_${randomPart}`;
}

function toneCardClasses(tone: SchedulerToastTone): string {
    switch (tone) {
        case "success":
            return [
                "border-emerald-200 bg-emerald-50/70 text-emerald-900",
                "dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-100",
            ].join(" ");

        case "info":
            return [
                "border-indigo-200 bg-indigo-50/70 text-indigo-900",
                "dark:border-indigo-900/40 dark:bg-indigo-950/30 dark:text-indigo-100",
            ].join(" ");

        case "warning":
            return [
                "border-amber-200 bg-amber-50/70 text-amber-900",
                "dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-100",
            ].join(" ");

        case "error":
            return [
                "border-rose-200 bg-rose-50/70 text-rose-900",
                "dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-100",
            ].join(" ");
    }
}

function toneAccentClasses(tone: SchedulerToastTone): string {
    switch (tone) {
        case "success":
            return "bg-emerald-500 dark:bg-emerald-400";
        case "info":
            return "bg-indigo-500 dark:bg-indigo-400";
        case "warning":
            return "bg-amber-500 dark:bg-amber-400";
        case "error":
            return "bg-rose-500 dark:bg-rose-400";
    }
}

function toneIconClasses(tone: SchedulerToastTone): string {
    switch (tone) {
        case "success":
            return "text-emerald-600 dark:text-emerald-400";
        case "info":
            return "text-indigo-600 dark:text-indigo-400";
        case "warning":
            return "text-amber-600 dark:text-amber-400";
        case "error":
            return "text-rose-600 dark:text-rose-400";
    }
}

function toneBodyClasses(tone: SchedulerToastTone): string {
    switch (tone) {
        case "success":
            return "text-emerald-700/95 dark:text-emerald-200/90";
        case "info":
            return "text-indigo-700/95 dark:text-indigo-200/90";
        case "warning":
            return "text-amber-700/95 dark:text-amber-200/90";
        case "error":
            return "text-rose-700/95 dark:text-rose-200/90";
    }
}

function toneCloseClasses(tone: SchedulerToastTone): string {
    switch (tone) {
        case "success":
            return "text-emerald-500/80 hover:text-emerald-700 dark:text-emerald-400/80 dark:hover:text-emerald-300";
        case "info":
            return "text-indigo-500/80 hover:text-indigo-700 dark:text-indigo-400/80 dark:hover:text-indigo-300";
        case "warning":
            return "text-amber-500/80 hover:text-amber-700 dark:text-amber-400/80 dark:hover:text-amber-300";
        case "error":
            return "text-rose-500/80 hover:text-rose-700 dark:text-rose-400/80 dark:hover:text-rose-300";
    }
}

function SchedulerToastIcon(props: { tone: SchedulerToastTone }) {
    const { tone } = props;

    if (tone === "success") {
        return (
            <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5" aria-hidden="true">
                <path
                    d="M4.5 10.1l3.2 3.2 7.8-8"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        );
    }

    if (tone === "warning") {
        return (
            <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5" aria-hidden="true">
                <path
                    d="M10 3.8l7 12.2H3l7-12.2Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                />
                <path
                    d="M10 8v3.8"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                />
                <circle cx="10" cy="14.7" r="0.9" fill="currentColor" />
            </svg>
        );
    }

    if (tone === "info") {
        return (
            <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5" aria-hidden="true">
                <circle cx="10" cy="10" r="6.2" stroke="currentColor" strokeWidth="1.7" />
                <path
                    d="M10 8.7v4"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                />
                <circle cx="10" cy="6.1" r="0.9" fill="currentColor" />
            </svg>
        );
    }

    return (
        <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5" aria-hidden="true">
            <circle cx="10" cy="10" r="6.2" stroke="currentColor" strokeWidth="1.7" />
            <path
                d="M7.3 7.3l5.4 5.4M12.7 7.3l-5.4 5.4"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
            />
        </svg>
    );
}

function SchedulerToastCard(props: {
    toast: SchedulerToastItem;
    onClose: (id: string) => void;
}) {
    const { toast, onClose } = props;

    return (
        <div
            className={[
                "pointer-events-auto w-full overflow-hidden rounded-xl border shadow-sm",
                "transition-all duration-200 ease-out",
                "flex",
                toneCardClasses(toast.tone),
            ].join(" ")}
            role="status"
            aria-live="polite"
        >
            <div className={["w-1.5 shrink-0", toneAccentClasses(toast.tone)].join(" ")} />

            <div className="flex flex-1 items-center gap-2.5 px-3 py-2">
                <div
                    className={[
                        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center",
                        toneIconClasses(toast.tone),
                    ].join(" ")}
                    aria-hidden="true"
                >
                    <SchedulerToastIcon tone={toast.tone} />
                </div>

                <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium leading-4 whitespace-nowrap">{toast.title}</div>

                    {toast.description ? (
                        <div
                            className={[
                                "mt-0.5 text-xs leading-5",
                                toneBodyClasses(toast.tone),
                            ].join(" ")}
                        >
                            {toast.description}
                        </div>
                    ) : null}

                    {toast.metaLines.length ? (
                        <div className="mt-0.5 space-y-0.5">
                            {toast.metaLines.map((line, index) => (
                                <div
                                    key={`${toast.id}_meta_${index}`}
                                    className={[
                                        "text-xs leading-5",
                                        toneBodyClasses(toast.tone),
                                    ].join(" ")}
                                >
                                    {line}
                                </div>
                            ))}
                        </div>
                    ) : null}
                </div>

                {toast.dismissible ? (
                    <button
                        type="button"
                        className={[
                            "shrink-0 rounded-md p-0.5 transition-colors",
                            toneCloseClasses(toast.tone),
                        ].join(" ")}
                        onClick={() => onClose(toast.id)}
                        aria-label="Dismiss notification"
                        title="Dismiss"
                    >
                        <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
                            <path
                                d="M6 6l8 8M14 6l-8 8"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                            />
                        </svg>
                    </button>
                ) : null}
            </div>
        </div>
    );
}

function SchedulerToastViewport(props: {
    toasts: SchedulerToastItem[];
    onClose: (id: string) => void;
}) {
    const { toasts, onClose } = props;

    return (
        <div
            className={[
                "pointer-events-none absolute left-1/2 top-[10px] -translate-x-1/2 z-[70]",
                "flex w-fit max-w-[900px] flex-col gap-2",
            ].join(" ")}
            aria-label="Scheduler notifications"
        >
            {toasts.map((toast) => (
                <SchedulerToastCard key={toast.id} toast={toast} onClose={onClose} />
            ))}
        </div>
    );
}

export function SchedulerToastProvider(props: { children: React.ReactNode }) {
    const { children } = props;

    const [toasts, setToasts] = useState<SchedulerToastItem[]>([]);
    const timersRef = useRef<Map<string, number>>(new Map());

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));

        const timer = timersRef.current.get(id);
        if (typeof timer === "number") {
            window.clearTimeout(timer);
            timersRef.current.delete(id);
        }
    }, []);

    const clearToasts = useCallback(() => {
        for (const timer of timersRef.current.values()) {
            window.clearTimeout(timer);
        }
        timersRef.current.clear();
        setToasts([]);
    }, []);

    const showToast = useCallback(
        (tone: SchedulerToastTone, input: SchedulerToastInput) => {
            const id = buildToastId();

            const nextToast: SchedulerToastItem = {
                id,
                tone,
                title: input.title,
                description: input.description,
                metaLines: Array.isArray(input.metaLines)
                    ? input.metaLines.filter((line) => line.trim().length > 0)
                    : [],
                createdAt: Date.now(),
                durationMs:
                    typeof input.durationMs === "number" && input.durationMs > 0
                        ? input.durationMs
                        : DEFAULT_DURATION_MS,
                dismissible: input.dismissible ?? true,
            };

            setToasts((prev) => [nextToast, ...prev]);

            const timer = window.setTimeout(() => {
                removeToast(id);
            }, nextToast.durationMs);

            timersRef.current.set(id, timer);

            return id;
        },
        [removeToast]
    );

    const success = useCallback(
        (input: SchedulerToastInput) => showToast("success", input),
        [showToast]
    );

    const info = useCallback(
        (input: SchedulerToastInput) => showToast("info", input),
        [showToast]
    );

    const warning = useCallback(
        (input: SchedulerToastInput) => showToast("warning", input),
        [showToast]
    );

    const error = useCallback(
        (input: SchedulerToastInput) => showToast("error", input),
        [showToast]
    );

    useEffect(() => {
        return () => {
            for (const timer of timersRef.current.values()) {
                window.clearTimeout(timer);
            }
            timersRef.current.clear();
        };
    }, []);

    const contextValue = useMemo<SchedulerToastContextValue>(
        () => ({
            showToast,
            removeToast,
            clearToasts,
            success,
            info,
            warning,
            error,
        }),
        [showToast, removeToast, clearToasts, success, info, warning, error]
    );

    return (
        <SchedulerToastContext.Provider value={contextValue}>
            <div className="relative h-full min-h-0">
                {children}
                <SchedulerToastViewport toasts={toasts} onClose={removeToast} />
            </div>
        </SchedulerToastContext.Provider>
    );
}

export function useSchedulerToast(): SchedulerToastContextValue {
    const context = useContext(SchedulerToastContext);

    if (!context) {
        throw new Error("useSchedulerToast must be used within SchedulerToastProvider.");
    }

    return context;
}