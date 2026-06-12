"use client";

import { useCallback, useMemo, useState } from "react";
import {
    EMPTY_WORKER_FORM,
    WorkerFormModal,
    buildReliabilityFromStatus,
    toFormState,
    type SchedulerWorkerRow,
    type WorkerFormMode,
    type WorkerFormState,
} from "@/components/scheduler/master-data/WorkerFormModal";

import { DisableWorkerDialog } from "@/components/scheduler/master-data/DisableWorkerDialog";

import type { FixedAssignmentSlot } from "@/components/scheduler/master-data/workerFixedAssignmentTypes";

type TranslateFn = (key: string) => string;

type RestaurantShiftOption = {
    startTime?: string;
    endTime?: string;
    start_time?: string;
    end_time?: string;
    operating_start_time?: string;
    operating_end_time?: string;
    required_skill?: string;
    skill?: string;
    label?: string;
    required_workers?: string;
};

type RestaurantOptionItem = {
    restaurant_id: string;
    name: string;
    active?: boolean;
    shifts?: RestaurantShiftOption[];
    coverage_requirements?: RestaurantShiftOption[];
    operating_slots?: RestaurantShiftOption[];
};

type LegacyWorkerUpsertRequest = {
    tenant_id: string;
    worker: {
        worker_id: string;
        worker_code?: string;
        name: string;
        worker_type: string;
        phone?: string;
        employer?: string;
        permit_type?: string;
        payment_type?: string;
        address?: string;
        referral?: string;
        pay_type?: string;
        hourly_rate?: number;
        daily_rate?: number;
        monthly_salary?: number;
        annual_leave_entitlement_days?: number;
        medical_leave_entitlement_days?: number;
        salary_effective_date?: string;
        gender?: string;
        preferred_language?: string;
        join_date?: string;
        end_date?: string;
        preferred_location?: string;
        preferred_locations?: string[];
        remark?: string;
        school?: string;
        active?: boolean;
        skills?: string[];
        assignment_mode?: string;
        working_package?: string;
        fixed_assignment_slots?: FixedAssignmentSlot[];
    };
};

type WorkerDeleteRequest = {
    tenant_id: string;
    worker_id: string;
};

type UpsertApiResponse = {
    ok?: boolean;
    item?: Partial<SchedulerWorkerRow> & {
        worker_id?: string;
        worker_code?: string;
        name?: string;
        worker_type?: string;
        pay_type?: string;
        hourly_rate?: number;
        daily_rate?: number;
        dailyRate?: number;
        monthly_salary?: number;
        annual_leave_entitlement_days?: number;
        medical_leave_entitlement_days?: number;
        salary_effective_date?: string;
        salaryEffectiveDate?: string;
        preferred_location?: string;
        preferred_locations?: string[];
        preferred_language?: string;
        join_date?: string;
        end_date?: string;
        permit_type?: string;
        payment_type?: string;
        address?: string;
        referral?: string;
        remark?: string;
        active?: boolean;
        assignment_mode?: string;
        working_package?: string;
        fixed_assignment_slots?: FixedAssignmentSlot[];
    };
    reason?: string;
};

type DeleteApiResponse = {
    ok?: boolean;
    reason?: string;
};

export type WorkerMasterActionControllerOptions = {
    tenantId: string;
    t: TranslateFn;
    restaurants?: RestaurantOptionItem[];
    onReloadWorkers: () => Promise<void>;
    onError?: (message: string) => void;
};

function parseSkills(skillsInput: string): string[] {
    return skillsInput
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean);
}

function parseCommaSeparatedList(input: string): string[] {
    return input
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
}

function parseOptionalNumberInput(value: string): number | undefined {
    const trimmed = value.trim();

    if (!trimmed) {
        return undefined;
    }

    const parsed = Number(trimmed);

    return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeEmploymentTypeForApi(value: string): string {
    const normalized = value.trim().toLowerCase();

    if (normalized === "part-time" || normalized === "part_time" || normalized === "pt") {
        return "part_time";
    }

    if (normalized === "full-time" || normalized === "full_time" || normalized === "ft") {
        return "full_time";
    }

    return normalized || "part_time";
}

function normalizeEmploymentTypeForUi(value?: string): string {
    const normalized = (value ?? "").trim().toLowerCase();

    if (normalized === "part_time" || normalized === "pt") return "Part-time";
    if (normalized === "full_time" || normalized === "ft") return "Full-time";

    return value?.trim() || "Part-time";
}

function normalizeStatusForUi(active: boolean): string {
    return active ? "active" : "inactive";
}

function normalizeWorkerFromApiItem(
    item: UpsertApiResponse["item"] | undefined,
    fallback: SchedulerWorkerRow
): SchedulerWorkerRow {
    if (!item) return fallback;

    const active =
        typeof item.active === "boolean"
            ? item.active
            : fallback.status.toLowerCase() === "active";

    const status = normalizeStatusForUi(active);

    return {
        ...fallback,
        workerId: (item.workerId || item.worker_id || fallback.workerId || "").trim(),
        workerCode: (item.workerCode || item.worker_code || fallback.workerCode || "").trim(),
        workerName: (item.workerName || item.name || fallback.workerName || "").trim(),
        employmentType: normalizeEmploymentTypeForUi(
            item.employmentType || item.worker_type || fallback.employmentType
        ),
        assignmentMode: (
            item.assignmentMode ||
            item.assignment_mode ||
            fallback.assignmentMode ||
            "FIXED"
        ) as "FIXED" | "FLOATER",
        workingPackage: (
            item.workingPackage ||
            item.working_package ||
            fallback.workingPackage ||
            "5_DAY"
        ) as "4_DAY" | "5_DAY" | "6_DAY",
        status,
        reliability: buildReliabilityFromStatus(status),
        preferredLocation: (
            item.preferredLocation ||
            item.preferred_location ||
            fallback.preferredLocation ||
            ""
        ).trim(),
        preferredLocations: Array.isArray(item.preferredLocations)
            ? item.preferredLocations
            : Array.isArray(item.preferred_locations)
                ? item.preferred_locations
                : fallback.preferredLocations ?? [],
        preferredLanguage: (
            item.preferredLanguage ||
            item.preferred_language ||
            fallback.preferredLanguage ||
            ""
        ).trim(),
        skills: Array.isArray(item.skills) ? item.skills : fallback.skills ?? [],
        phone: (item.phone || fallback.phone || "").trim(),
        employer: (item.employer || fallback.employer || "").trim(),
        permitType: (item.permit_type || fallback.permitType || "").trim(),
        paymentType: (item.payment_type || fallback.paymentType || "").trim(),
        address: (item.address || fallback.address || "").trim(),
        referral: (item.referral || fallback.referral || "").trim(),
        payType: (
            item.payType ||
            item.pay_type ||
            fallback.payType ||
            ""
        ).trim(),

        hourlyRate:
            item.hourlyRate ??
            item.hourly_rate ??
            fallback.hourlyRate,

        dailyRate:
            item.dailyRate ??
            item.daily_rate ??
            fallback.dailyRate,

        monthlySalary:
            item.monthlySalary ??
            item.monthly_salary ??
            fallback.monthlySalary,

        annualLeaveEntitlementDays:
            item.annualLeaveEntitlementDays ??
            item.annual_leave_entitlement_days ??
            fallback.annualLeaveEntitlementDays,

        medicalLeaveEntitlementDays:
            item.medicalLeaveEntitlementDays ??
            item.medical_leave_entitlement_days ??
            fallback.medicalLeaveEntitlementDays,

        salaryEffectiveDate: (
            item.salaryEffectiveDate ||
            item.salary_effective_date ||
            fallback.salaryEffectiveDate ||
            ""
        ).trim(),

        school: (item.school || fallback.school || "").trim(),
        joinDate: (item.joinDate || item.join_date || fallback.joinDate || "").trim(),
        endDate: (item.endDate || item.end_date || fallback.endDate || "").trim(),
        gender: (item.gender || fallback.gender || "").trim(),
        fixedAssignmentSlots:
            item.fixedAssignmentSlots ??
            item.fixed_assignment_slots ??
            fallback.fixedAssignmentSlots ??
            [],
        remarks: (item.remark || fallback.remarks || "").trim(),
    };
}

function buildLegacyWorkerUpsertRequest(
    tenantId: string,
    form: WorkerFormState
): LegacyWorkerUpsertRequest {
    const workerId = form.workerId.trim();
    const workerCode = form.workerCode.trim();
    const workerName = form.workerName.trim();
    const preferredLocation = form.preferredLocation.trim();
    const preferredLocations = parseCommaSeparatedList(form.preferredLocationsInput);
    const normalizedStatus = form.status.trim().toLowerCase();
    const skills = parseSkills(form.skillsInput);

    return {
        tenant_id: tenantId,
        worker: {
            worker_id: workerId,
            worker_code: workerCode || workerId,
            name: workerName,
            worker_type: normalizeEmploymentTypeForApi(form.employmentType),
            phone: form.phone.trim() || undefined,
            employer: form.employer.trim() || undefined,
            permit_type: form.permitType.trim() || undefined,
            payment_type: form.paymentType.trim() || undefined,
            address: form.address.trim() || undefined,
            referral: form.referral.trim() || undefined,
            pay_type: form.payType.trim() || undefined,
            hourly_rate: parseOptionalNumberInput(form.hourlyRate),
            daily_rate: parseOptionalNumberInput(form.dailyRate),
            monthly_salary: parseOptionalNumberInput(form.monthlySalary),
            annual_leave_entitlement_days: parseOptionalNumberInput(
                form.annualLeaveEntitlementDays
            ),
            medical_leave_entitlement_days: parseOptionalNumberInput(
                form.medicalLeaveEntitlementDays
            ),
            salary_effective_date: form.salaryEffectiveDate.trim() || undefined,
            gender: form.gender.trim() || undefined,
            preferred_language: form.preferredLanguage.trim() || undefined,
            join_date: form.joinDate || undefined,
            end_date: form.endDate || undefined,
            preferred_location: preferredLocation || undefined,
            preferred_locations:
                preferredLocations.length > 0
                    ? preferredLocations
                    : preferredLocation
                        ? [preferredLocation]
                        : [],
            remark: form.remarks.trim() || undefined,
            school: form.school.trim() || undefined,
            active: normalizedStatus === "active",
            skills,
            assignment_mode: form.assignmentMode || undefined,
            working_package: form.workingPackage || undefined,
            fixed_assignment_slots: form.fixedAssignmentSlots,
        },
    };
}

export function useWorkerMasterActionController({
    tenantId,
    t,
    restaurants = [],
    onReloadWorkers,
    onError,
}: WorkerMasterActionControllerOptions) {
    const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
    const [workerFormMode, setWorkerFormMode] = useState<WorkerFormMode>("add");
    const [workerForm, setWorkerForm] =
        useState<WorkerFormState>(EMPTY_WORKER_FORM);

    const [workerToDisable, setWorkerToDisable] =
        useState<SchedulerWorkerRow | null>(null);

    const [isSavingWorker, setIsSavingWorker] = useState(false);
    const [isDisablingWorker, setIsDisablingWorker] = useState(false);

    const outletOptions = useMemo(() => {
        return restaurants
            .filter((restaurant) => restaurant.active !== false)
            .map((restaurant) => {
                const id = restaurant.restaurant_id?.trim() ?? "";
                const label = restaurant.name?.trim() || id;

                const rawShifts =
                    restaurant.shifts ??
                    restaurant.coverage_requirements ??
                    restaurant.operating_slots ??
                    [];

                return {
                    id,
                    label,
                    shifts: rawShifts.map((shift) => ({
                        startTime:
                            shift.startTime ??
                            shift.start_time ??
                            shift.operating_start_time ??
                            "11:00",
                        endTime:
                            shift.endTime ??
                            shift.end_time ??
                            shift.operating_end_time ??
                            "23:00",
                        skill: shift.skill ?? shift.required_skill ?? "",
                        label:
                            shift.label ??
                            [
                                `${shift.startTime ?? shift.start_time ?? shift.operating_start_time ?? "11:00"} - ${shift.endTime ?? shift.end_time ?? shift.operating_end_time ?? "23:00"
                                }`,
                                shift.skill ?? shift.required_skill ?? "",
                                shift.required_workers ?? "",
                            ]
                                .filter(Boolean)
                                .join(" · "),
                    })),
                };
            })
            .filter((option) => option.id.length > 0 && option.label.length > 0)
            .sort((a, b) => a.label.localeCompare(b.label));
    }, [restaurants]);

    const openAddWorkerModal = useCallback((): void => {
        setWorkerFormMode("add");
        setWorkerForm(EMPTY_WORKER_FORM);
        setIsWorkerModalOpen(true);
    }, []);

    const openEditWorkerModal = useCallback((worker: SchedulerWorkerRow): void => {
        setWorkerFormMode("edit");
        setWorkerForm(toFormState(worker));
        setIsWorkerModalOpen(true);
    }, []);

    const closeWorkerModal = useCallback((): void => {
        if (isSavingWorker) return;

        setIsWorkerModalOpen(false);
        setWorkerForm(EMPTY_WORKER_FORM);
    }, [isSavingWorker]);

    const handleFormChange = useCallback(
        <K extends keyof WorkerFormState>(key: K, value: WorkerFormState[K]): void => {
            setWorkerForm((prev) => ({
                ...prev,
                [key]: value,
            }));
        },
        []
    );

    const handleSaveWorker = useCallback(async (): Promise<void> => {
        const workerId = workerForm.workerId.trim();
        const workerName = workerForm.workerName.trim();
        const preferredLocation = workerForm.preferredLocation.trim();
        const preferredLocations = parseCommaSeparatedList(
            workerForm.preferredLocationsInput
        );

        console.log(
            "[Worker Save] Final WorkerFormState",
            JSON.parse(JSON.stringify(workerForm))
        );

        if (!workerId || !workerName) {
            window.alert(t("scheduler.masterData.workers.errors.requiredNameAndId"));
            return;
        }

        setIsSavingWorker(true);

        const fallbackWorker: SchedulerWorkerRow = {
            workerId,
            workerCode: workerForm.workerCode.trim() || workerId,
            workerName,
            employmentType: normalizeEmploymentTypeForUi(workerForm.employmentType),
            assignmentMode: workerForm.assignmentMode,
            workingPackage: workerForm.workingPackage,
            status: workerForm.status.trim().toLowerCase() || "active",
            reliability: buildReliabilityFromStatus(
                workerForm.status.trim().toLowerCase() || "active"
            ),
            preferredLocation,
            preferredLocations:
                preferredLocations.length > 0
                    ? preferredLocations
                    : preferredLocation
                        ? [preferredLocation]
                        : [],
            preferredLanguage: workerForm.preferredLanguage.trim(),
            skills: parseSkills(workerForm.skillsInput),
            phone: workerForm.phone.trim(),
            employer: workerForm.employer.trim(),
            permitType: workerForm.permitType.trim(),
            paymentType: workerForm.paymentType.trim(),
            address: workerForm.address.trim(),
            referral: workerForm.referral.trim(),
            payType: workerForm.payType.trim(),
            hourlyRate: parseOptionalNumberInput(workerForm.hourlyRate),
            dailyRate: parseOptionalNumberInput(workerForm.dailyRate),
            monthlySalary: parseOptionalNumberInput(workerForm.monthlySalary),
            annualLeaveEntitlementDays: parseOptionalNumberInput(
                workerForm.annualLeaveEntitlementDays
            ),
            medicalLeaveEntitlementDays: parseOptionalNumberInput(
                workerForm.medicalLeaveEntitlementDays
            ),
            salaryEffectiveDate: workerForm.salaryEffectiveDate,
            school: workerForm.school.trim(),
            planningLabel: "",
            workerDisplayLabel: "",
            joinDate: workerForm.joinDate,
            endDate: workerForm.endDate,
            gender: workerForm.gender.trim(),
            remarks: workerForm.remarks.trim(),
            fixedAssignmentSlots: workerForm.fixedAssignmentSlots,
        };

        console.log(
            "[Worker Save] fallbackWorker",
            JSON.parse(JSON.stringify(fallbackWorker))
        );

        try {
            const payload = buildLegacyWorkerUpsertRequest(tenantId, workerForm);

            console.log(
                "[Worker Save] API Payload",
                JSON.parse(JSON.stringify(payload))
            );

            const response = await fetch("/api/scheduler/master/worker/upsert", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            const data = (await response.json()) as UpsertApiResponse;

            console.log(
                "[Worker Save] API Response",
                JSON.parse(JSON.stringify(data))
            );

            if (!response.ok || !data.ok) {
                throw new Error(
                    data.reason || t("scheduler.masterData.workers.errors.save")
                );
            }

            normalizeWorkerFromApiItem(data.item, fallbackWorker);

            setIsWorkerModalOpen(false);
            setWorkerForm(EMPTY_WORKER_FORM);

            await onReloadWorkers();
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : t("scheduler.masterData.workers.errors.save");

            onError?.(message);
            window.alert(message);
        } finally {
            setIsSavingWorker(false);
        }
    }, [tenantId, workerForm, t, onReloadWorkers, onError]);

    const openDisableWorkerDialog = useCallback(
        (worker: SchedulerWorkerRow): void => {
            setWorkerToDisable(worker);
        },
        []
    );

    const closeDisableWorkerDialog = useCallback((): void => {
        if (isDisablingWorker) return;
        setWorkerToDisable(null);
    }, [isDisablingWorker]);

    const confirmDisableWorker = useCallback(async (): Promise<void> => {
        if (!workerToDisable) return;

        setIsDisablingWorker(true);

        try {
            const payload: WorkerDeleteRequest = {
                tenant_id: tenantId,
                worker_id: workerToDisable.workerId,
            };

            const response = await fetch("/api/scheduler/master/worker/delete", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            const data = (await response.json()) as DeleteApiResponse;

            if (!response.ok || !data.ok) {
                throw new Error(
                    data.reason || t("scheduler.masterData.workers.errors.disable")
                );
            }

            setWorkerToDisable(null);
            await onReloadWorkers();
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : t("scheduler.masterData.workers.errors.disable");

            onError?.(message);
            window.alert(message);
        } finally {
            setIsDisablingWorker(false);
        }
    }, [tenantId, workerToDisable, t, onReloadWorkers, onError]);

    const enableWorker = useCallback(
        async (worker: SchedulerWorkerRow): Promise<void> => {
            setIsDisablingWorker(true);

            const nextStatus = "active";

            const nextPreferredLocations =
                worker.preferredLocations && worker.preferredLocations.length > 0
                    ? worker.preferredLocations.join(", ")
                    : worker.preferredLocation || "";

            const formState: WorkerFormState = {
                workerId: worker.workerId,
                workerCode: worker.workerCode || worker.workerId,
                workerName: worker.workerName,
                employmentType:
                    worker.employmentType?.toLowerCase().includes("full")
                        ? "full-time"
                        : "part-time",
                assignmentMode: (worker.assignmentMode || "FIXED") as "FIXED" | "FLOATER",
                workingPackage: (worker.workingPackage || "5_DAY") as
                    | "4_DAY"
                    | "5_DAY"
                    | "6_DAY",
                status: nextStatus,
                phone: worker.phone || "",
                employer: worker.employer || "",
                permitType: worker.permitType || "",
                paymentType: worker.paymentType || "",
                address: worker.address || "",
                referral: worker.referral || "",
                payType: worker.payType || "",
                hourlyRate:
                    typeof worker.hourlyRate === "number"
                        ? String(worker.hourlyRate)
                        : "",
                dailyRate:
                    typeof worker.dailyRate === "number"
                        ? String(worker.dailyRate)
                        : "",
                monthlySalary:
                    typeof worker.monthlySalary === "number"
                        ? String(worker.monthlySalary)
                        : "",
                annualLeaveEntitlementDays:
                    typeof worker.annualLeaveEntitlementDays === "number"
                        ? String(worker.annualLeaveEntitlementDays)
                        : "",
                medicalLeaveEntitlementDays:
                    typeof worker.medicalLeaveEntitlementDays === "number"
                        ? String(worker.medicalLeaveEntitlementDays)
                        : "",
                salaryEffectiveDate: worker.salaryEffectiveDate || "",
                preferredLocation: worker.preferredLocation || "",
                preferredLocationsInput: nextPreferredLocations,
                preferredLanguage: worker.preferredLanguage || "",
                school: worker.school || "",
                skillsInput: (worker.skills || []).join(", "),
                joinDate: worker.joinDate || "",
                endDate: worker.endDate || "",
                gender: worker.gender || "",
                remarks: worker.remarks || "",
                fixedAssignmentSlots: worker.fixedAssignmentSlots ?? [],
            };

            try {
                const payload = buildLegacyWorkerUpsertRequest(tenantId, formState);

                const response = await fetch("/api/scheduler/master/worker/upsert", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(payload),
                });

                const data = (await response.json()) as UpsertApiResponse;

                if (!response.ok || !data.ok) {
                    throw new Error(data.reason || "Failed to enable worker");
                }

                await onReloadWorkers();
            } catch (error) {
                const message =
                    error instanceof Error ? error.message : "Failed to enable worker";

                onError?.(message);
                window.alert(message);
            } finally {
                setIsDisablingWorker(false);
            }
        },
        [tenantId, onReloadWorkers, onError]
    );

    const dialogs = (
        <>
            <WorkerFormModal
                isOpen={isWorkerModalOpen}
                mode={workerFormMode}
                form={workerForm}
                isSaving={isSavingWorker}
                onClose={closeWorkerModal}
                onChange={handleFormChange}
                onSave={handleSaveWorker}
                outletOptions={outletOptions}
            />

            <DisableWorkerDialog
                worker={workerToDisable}
                onCancel={closeDisableWorkerDialog}
                onConfirm={confirmDisableWorker}
            />
        </>
    );

    return {
        dialogs,
        outletOptions,
        isSavingWorker,
        isDisablingWorker,
        openAddWorkerModal,
        openEditWorkerModal,
        openDisableWorkerDialog,
        enableWorker,
        closeWorkerModal,
        closeDisableWorkerDialog,
        handleFormChange,
        handleSaveWorker,
        confirmDisableWorker,
    };
}

export type WorkerMasterActionController = ReturnType<
    typeof useWorkerMasterActionController
>;