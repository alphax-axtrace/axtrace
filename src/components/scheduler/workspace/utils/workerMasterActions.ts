/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/utils/workerMasterActions.ts
   ====================================================================== */

import type { SchedulerWorkerRow } from "@/components/scheduler/master-data/WorkerFormModal";

type TranslateFn = (key: string) => string;

export type WorkerMasterActionKey =
    | "viewProfile"
    | "edit"
    | "disable"
    | "enable"
    | "copyAvailabilityLink"
    | "requestAvailability";

export type WorkerMasterActionTone =
    | "default"
    | "primary"
    | "danger"
    | "success";

export type WorkerMasterActionContext = {
    onViewProfile?: (worker: SchedulerWorkerRow) => void;
    onEdit?: (worker: SchedulerWorkerRow) => void;
    onDisable?: (worker: SchedulerWorkerRow) => void;
    onEnable?: (worker: SchedulerWorkerRow) => Promise<void> | void;
    onCopied?: (workerId: string) => void;
    onRequested?: (workerId: string) => void;
    onError?: (message: string) => void;
};

export type WorkerMasterActionConfig = {
    key: WorkerMasterActionKey;
    label: string;
    title: string;
    tone: WorkerMasterActionTone;
    visible: (worker: SchedulerWorkerRow) => boolean;
    execute: (
        worker: SchedulerWorkerRow,
        context: WorkerMasterActionContext
    ) => Promise<void> | void;
};

function showError(
    context: WorkerMasterActionContext,
    message: string
): void {
    context.onError?.(message);
}

async function requestAvailability(
    worker: SchedulerWorkerRow,
    context: WorkerMasterActionContext,
    t: TranslateFn
): Promise<void> {
    if (!worker.phone?.trim()) {
        showError(context, t("scheduler.masterData.workers.errors.phoneMissing"));
        return;
    }

    const response = await fetch("/api/workforce/availability/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            worker_id: worker.workerId,
            worker_name: worker.workerName,
            phone: worker.phone,
            preferred_language: worker.preferredLanguage,
            employment_type: worker.employmentType,
        }),
    });

    if (!response.ok) {
        showError(context, t("scheduler.masterData.workers.actions.errors.createAvailabilityRequestFailed"));
        return;
    }

    const result = (await response.json()) as {
        ok?: boolean;
        backend_send?: boolean;
        phone?: string;
        message?: string;
    };

    if (result.ok) {
        context.onRequested?.(worker.workerId);
    }

    if (result.ok && result.backend_send) return;

    if (result.phone && result.message) {
        const phone = result.phone.replace(/\D/g, "");
        const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(result.message)}`;
        window.open(whatsappUrl, "_blank", "noopener,noreferrer");
        return;
    }

    showError(context, t("scheduler.masterData.workers.errors.sendAvailabilityRequestFailed"));
}

async function copyAvailabilityLink(
    worker: SchedulerWorkerRow,
    context: WorkerMasterActionContext,
    t: TranslateFn
): Promise<void> {
    const response = await fetch("/api/workforce/availability/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            mode: "copy_link",
            worker_id: worker.workerId,
            worker_name: worker.workerName,
            phone: worker.phone,
            preferred_language: worker.preferredLanguage,
            employment_type: worker.employmentType,
        }),
    });

    if (!response.ok) {
        showError(context, t("scheduler.masterData.workers.errors.createAvailabilityLinkFailed"));
        return;
    }

    const result = (await response.json()) as { url?: string };

    if (!result.url) {
        showError(context, t("scheduler.masterData.workers.errors.availabilityLinkMissing"));
        return;
    }

    await navigator.clipboard.writeText(result.url);
    context.onCopied?.(worker.workerId);
}

export function buildWorkerMasterActions(
    t: TranslateFn
): WorkerMasterActionConfig[] {
    return [
        {
            key: "viewProfile",
            label: t("scheduler.masterData.workers.form.actions.viewProfile"),
            title: t("scheduler.masterData.workers.form.actions.viewProfile"),
            tone: "primary",
            visible: () => true,
            execute: (worker, context) => context.onViewProfile?.(worker),
        },
        {
            key: "copyAvailabilityLink",
            label: t("scheduler.masterData.workers.form.actions.copyAvailabilityLink"),
            title: t("scheduler.masterData.workers.form.actions.copyAvailabilityLink"),
            tone: "primary",
            visible: () => true,
            execute: (worker, context) => copyAvailabilityLink(worker, context, t),
        },
        {
            key: "requestAvailability",
            label: t("scheduler.masterData.workers.form.actions.requestAvailability"),
            title: t("scheduler.masterData.workers.form.actions.requestAvailability"),
            tone: "primary",
            visible: () => true,
            execute: (worker, context) => requestAvailability(worker, context, t),
        },
        {
            key: "edit",
            label: t("scheduler.common.edit"),
            title: t("scheduler.common.edit"),
            tone: "default",
            visible: () => true,
            execute: (worker, context) => context.onEdit?.(worker),
        },
        {
            key: "disable",
            label: t("scheduler.common.disable"),
            title: t("scheduler.common.disable"),
            tone: "danger",
            visible: (worker) => worker.status.toLowerCase() === "active",
            execute: (worker, context) => context.onDisable?.(worker),
        },
        {
            key: "enable",
            label: t("scheduler.common.enable"),
            title: t("scheduler.common.enable"),
            tone: "success",
            visible: (worker) => worker.status.toLowerCase() !== "active",
            execute: async (worker, context) => {
                await context.onEnable?.(worker);
            },
        },
    ];
}

export function getVisibleWorkerMasterActions(
    worker: SchedulerWorkerRow,
    actions: WorkerMasterActionConfig[]
): WorkerMasterActionConfig[] {
    return actions.filter((action) => action.visible(worker));
}