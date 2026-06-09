"use client";
/* ======================================================================
   src/components/scheduler/master-data/WorkerProfileView.tsx
   ====================================================================== */

import { Ban, MoreVertical, Pencil } from "lucide-react";
import { useI18n } from "@/i18n/LanguageProvider";
import type { SchedulerWorkerRow } from "./WorkerFormModal";

type WorkerProfileViewProps = {
    worker: SchedulerWorkerRow;
    onEdit?: (worker: SchedulerWorkerRow) => void;
    onDisable?: (worker: SchedulerWorkerRow) => void;
};

function formatValue(value?: string): string {
    const trimmed = value?.trim();
    return trimmed ? trimmed : "—";
}

function getInitials(worker: SchedulerWorkerRow): string {
    const base = worker.workerName || worker.workerId || "WK";
    const parts = base.split(/\s+/).filter(Boolean);

    if (parts.length >= 2) {
        return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
    }

    return base.slice(0, 2).toUpperCase();
}

function getWorkingPackageLabel(value?: string): string {
    if (value === "4_DAY") return "4 Days";
    if (value === "6_DAY") return "6 Days";
    return "5 Days";
}

function getAssignmentLabel(value?: string): string {
    return value === "FLOATER" ? "Floater" : "Fixed";
}

export default function WorkerProfileView({
    worker,
    onEdit,
    onDisable,
}: WorkerProfileViewProps) {
    const { t } = useI18n();

    const isActive = worker.status?.toLowerCase() === "active";
    const preferredLocations = worker.preferredLocations ?? [];
    const skills = worker.skills ?? [];
    const fixedShifts = worker.fixedAssignmentSlots ?? [];

    return (
        <div className="space-y-4">
            <section className="grid gap-3 lg:grid-cols-[1fr_160px_160px]">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-xl font-bold text-blue-700 ring-1 ring-blue-100">
                            {getInitials(worker)}
                            <span
                                className={[
                                    "absolute bottom-1 right-1 h-3 w-3 rounded-full ring-2 ring-white",
                                    isActive ? "bg-emerald-500" : "bg-slate-400",
                                ].join(" ")}
                            />
                        </div>

                        <div className="min-w-0 flex-1">
                            <h2 className="truncate text-xl font-semibold text-slate-900">
                                {worker.workerName}
                            </h2>

                            <div className="mt-1 text-sm text-slate-500">
                                {worker.workerCode || worker.workerId}
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                                <Badge tone="green">
                                    {isActive
                                        ? t("scheduler.masterData.workers.status.active")
                                        : t("scheduler.masterData.workers.status.inactive")}
                                </Badge>

                                <Badge tone="blue">{worker.employmentType}</Badge>

                                <Badge tone="green">
                                    {t("scheduler.masterData.workers.profile.status.goodReliability")}
                                </Badge>
                            </div>
                        </div>

                        <div className="hidden min-w-[260px] grid-cols-1 gap-2 border-l border-slate-200 pl-5 text-sm text-slate-700 md:grid">
                            <MiniInfo
                                label={t("scheduler.masterData.workers.profile.fields.phoneNumber")}
                                value={formatValue(worker.phone)}
                            />
                            <MiniInfo
                                label={t("scheduler.masterData.workers.columns.preferredLocation")}
                                value={formatValue(preferredLocations[0] || worker.preferredLocation)}
                            />
                            <MiniInfo
                                label={t("scheduler.masterData.workers.drawer.preferredLanguage")}
                                value={formatValue(worker.preferredLanguage)}
                            />
                            <MiniInfo
                                label={t("scheduler.masterData.workers.columns.skills")}
                                value={skills.length ? skills.join(", ") : "—"}
                            />
                        </div>

                        <div className="hidden min-w-[210px] grid-cols-1 gap-2 border-l border-slate-200 pl-5 text-sm text-slate-700 lg:grid">
                            <MiniInfo
                                label={t("scheduler.masterData.workers.drawer.joinDate")}
                                value={formatValue(worker.joinDate)}
                            />
                            <MiniInfo
                                label={t("scheduler.masterData.workers.drawer.employer")}
                                value={formatValue(worker.employer)}
                            />
                            <MiniInfo
                                label={t("scheduler.masterData.workers.drawer.preferredLanguage")}
                                value={formatValue(worker.preferredLanguage)}
                            />
                        </div>
                    </div>
                </div>

                <StatusCard
                    title={t("scheduler.masterData.workers.drawer.schedulingStatus")}
                    value={
                        isActive
                            ? t("scheduler.masterData.workers.drawer.eligible")
                            : t("scheduler.masterData.workers.drawer.excluded")
                    }
                    subtitle={
                        isActive
                            ? t("scheduler.masterData.workers.profile.status.canBeScheduled")
                            : t("scheduler.masterData.workers.profile.status.cannotBeScheduled")
                    }
                />

                <StatusCard
                    title={t("scheduler.masterData.workers.drawer.governance")}
                    value="—"
                    subtitle={t("scheduler.masterData.workers.profile.status.mvpPlaceholder")}
                />
            </section>

            <div className="border-b border-slate-200">
                <div className="flex gap-6 overflow-x-auto text-sm font-medium">
                    {[
                        t("scheduler.masterData.workers.profile.tabs.overview"),
                        t("scheduler.masterData.workers.profile.tabs.availability"),
                        t("scheduler.masterData.workers.profile.tabs.employment"),
                        t("scheduler.masterData.workers.profile.tabs.assignments"),
                        t("scheduler.masterData.workers.profile.tabs.payroll"),
                        t("scheduler.masterData.workers.profile.tabs.auditLog"),
                        t("scheduler.masterData.workers.profile.tabs.documents"),
                        t("scheduler.masterData.workers.profile.tabs.notes"),
                    ].map((tab, index) => (
                        <button
                            key={tab}
                            type="button"
                            className={[
                                "whitespace-nowrap border-b-2 px-1 py-3",
                                index === 0
                                    ? "border-blue-600 text-blue-600"
                                    : "border-transparent text-slate-500",
                            ].join(" ")}
                        >
                            {tab}
                        </button>
                    ))}
                </div>
            </div>

            <section className="grid gap-4 xl:grid-cols-3">
                <ProfileCard title={t("scheduler.masterData.workers.profile.tabs.overview")}>
                    <Field
                        label={t("scheduler.masterData.workers.profile.fields.workerType")}
                        value={worker.employmentType}
                    />
                    <Field
                        label={t("scheduler.masterData.workers.profile.fields.assignmentMode")}
                        value={getAssignmentLabel(worker.assignmentMode)}
                    />
                    <Field
                        label={t("scheduler.masterData.workers.profile.fields.workingPackage")}
                        value={getWorkingPackageLabel(worker.workingPackage)}
                    />
                    <Field
                        label={t("scheduler.masterData.workers.drawer.gender")}
                        value={formatValue(worker.gender)}
                    />
                    <Field
                        label={t("scheduler.masterData.workers.profile.fields.phoneNumber")}
                        value={formatValue(worker.phone)}
                    />
                    <Field
                        label={t("scheduler.masterData.workers.drawer.preferredLocations")}
                        value={
                            preferredLocations.length
                                ? preferredLocations.join(", ")
                                : formatValue(worker.preferredLocation)
                        }
                    />
                </ProfileCard>

                <ProfileCard
                    title={t("scheduler.masterData.workers.profile.sections.latestAvailability")}
                >
                    <AvailabilityRow day="Mon" value="—" status="—" />
                    <AvailabilityRow day="Tue" value="—" status="—" />
                    <AvailabilityRow day="Wed" value="—" status="—" />
                    <AvailabilityRow day="Thu" value="—" status="—" />
                    <AvailabilityRow day="Fri" value="—" status="—" />
                    <AvailabilityRow day="Sat" value="—" status="—" />
                    <AvailabilityRow day="Sun" value="—" status="—" />
                </ProfileCard>

                <ProfileCard title={t("scheduler.masterData.workers.drawer.reliabilityDiscipline")}>
                    <Field
                        label={t("scheduler.masterData.workers.drawer.reliabilityScore")}
                        value={t("scheduler.masterData.workers.reliability.good")}
                    />
                    <Field
                        label={t("scheduler.masterData.workers.drawer.complaints")}
                        value="0"
                    />
                    <Field
                        label={t("scheduler.masterData.workers.drawer.noResponse")}
                        value="0"
                    />
                    <Field
                        label={t("scheduler.masterData.workers.drawer.attendance")}
                        value="0"
                    />
                </ProfileCard>

                <ProfileCard title={t("scheduler.masterData.workers.drawer.employmentMatching")}>
                    <Field
                        label={t("scheduler.masterData.workers.form.fields.employmentType")}
                        value={worker.employmentType}
                    />
                    <Field
                        label={t("scheduler.masterData.workers.drawer.employer")}
                        value={formatValue(worker.employer)}
                    />
                    <Field
                        label={t("scheduler.masterData.workers.drawer.paymentType")}
                        value={formatValue(worker.paymentType)}
                    />
                    <Field
                        label={t("scheduler.masterData.workers.drawer.permitType")}
                        value={formatValue(worker.permitType)}
                    />
                    <Field
                        label={t("scheduler.masterData.workers.drawer.school")}
                        value={formatValue(worker.school)}
                    />
                    <Field
                        label={t("scheduler.masterData.workers.drawer.joinDate")}
                        value={formatValue(worker.joinDate)}
                    />
                    <Field
                        label={t("scheduler.masterData.workers.drawer.endDate")}
                        value={formatValue(worker.endDate)}
                    />
                </ProfileCard>

                <ProfileCard title={t("scheduler.masterData.workers.columns.skills")}>
                    <div className="flex flex-wrap gap-2">
                        {skills.length ? (
                            skills.map((skill) => (
                                <span
                                    key={skill}
                                    className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                                >
                                    {skill}
                                </span>
                            ))
                        ) : (
                            <span className="text-sm text-slate-400">
                                {t("scheduler.masterData.workers.noSkillsRecorded")}
                            </span>
                        )}
                    </div>
                </ProfileCard>

                <ProfileCard title={t("scheduler.masterData.workers.profile.sections.fixedAssignment")}>
                    <Field
                        label={t("scheduler.masterData.workers.profile.fields.primaryOutlet")}
                        value={formatValue(preferredLocations[0] || worker.preferredLocation)}
                    />
                    <Field
                        label={t("scheduler.masterData.workers.profile.sections.fixedAssignment")}
                        value={worker.assignmentMode === "FIXED" ? "Yes" : "No"}
                    />

                    <div className="mt-3 space-y-1 text-sm text-slate-700">
                        {fixedShifts.length ? (
                            fixedShifts.map((shift, index) => (
                                <div key={`${shift.locationId}-${shift.startTime}-${index}`}>
                                    • {shift.startTime} - {shift.endTime}
                                </div>
                            ))
                        ) : (
                            <div className="text-slate-400">
                                {t("scheduler.masterData.workers.profile.status.noFixedShifts")}
                            </div>
                        )}
                    </div>
                </ProfileCard>

                <ProfileCard
                    title={t("scheduler.masterData.workers.profile.sections.timeline")}
                    className="xl:col-span-2"
                >
                    <TimelineRow
                        label={t("scheduler.masterData.workers.drawer.profile")}
                        value="System"
                    />
                    <TimelineRow
                        label={t("scheduler.masterData.workers.status.active")}
                        value="System"
                    />
                </ProfileCard>

                <ProfileCard title={t("scheduler.masterData.workers.profile.tabs.notes")}>
                    <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-slate-700">
                        {worker.remarks?.trim() ||
                            t("scheduler.masterData.workers.profile.status.noSupervisorNotes")}
                    </div>
                </ProfileCard>
            </section>
        </div>
    );
}

function ProfileCard({
    title,
    children,
    className = "",
}: {
    title: string;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <section
            className={[
                "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm",
                className,
            ].join(" ")}
        >
            <h3 className="mb-4 text-sm font-semibold text-slate-900">{title}</h3>
            <div className="space-y-3">{children}</div>
        </section>
    );
}

function Field({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <div className="grid grid-cols-[150px_1fr] gap-3 text-sm">
            <div className="text-slate-500">{label}</div>
            <div className="font-medium text-slate-900">{value}</div>
        </div>
    );
}

function MiniInfo({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <div>
            <div className="text-[11px] font-medium text-slate-400">{label}</div>
            <div className="text-xs font-semibold text-slate-700">{value}</div>
        </div>
    );
}

function Badge({
    children,
    tone,
}: {
    children: React.ReactNode;
    tone: "green" | "blue";
}) {
    return (
        <span
            className={[
                "rounded-full px-2.5 py-1 text-xs font-semibold",
                tone === "green"
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
                    : "bg-blue-50 text-blue-700 ring-1 ring-blue-100",
            ].join(" ")}
        >
            {children}
        </span>
    );
}

function StatusCard({
    title,
    value,
    subtitle,
}: {
    title: string;
    value: string;
    subtitle: string;
}) {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
            <div className="text-xs font-semibold text-slate-600">{title}</div>
            <div className="mt-4 text-lg font-bold text-emerald-600">{value}</div>
            <div className="mt-2 text-xs text-slate-500">{subtitle}</div>
        </section>
    );
}

function AvailabilityRow({
    day,
    value,
    status,
}: {
    day: string;
    value: string;
    status: string;
}) {
    return (
        <div className="grid grid-cols-[80px_1fr_100px] gap-2 border-b border-slate-100 pb-2 text-sm last:border-b-0">
            <div className="text-slate-700">{day}</div>
            <div className="font-medium text-slate-900">{value}</div>
            <div className="text-right text-xs text-slate-400">{status}</div>
        </div>
    );
}

function TimelineRow({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <div className="grid grid-cols-[14px_1fr_100px] items-center gap-3 text-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-slate-700">{label}</span>
            <span className="text-right text-slate-500">{value}</span>
        </div>
    );
}