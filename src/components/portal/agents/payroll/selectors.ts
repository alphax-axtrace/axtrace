export function formatPayrollAmount(value: number, currency = "SGD"): string {
    return value.toLocaleString("en-SG", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export function formatPayrollRaw(
    value: string,
): string {
    if (!value) {
        return "-";
    }

    return value
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function getPayrollStatusLabelKey(
    status: string,
): string {
    switch (status) {
        case "READY":
            return "payroll.status.ready";

        case "WARNING":
            return "payroll.status.warning";

        case "BLOCKED":
            return "payroll.status.blocked";

        default:
            return "payroll.status.unknown";
    }
}

export function getPayrollStatusClass(status: string): string {
    if (status === "READY") {
        return "bg-emerald-50 text-emerald-700 ring-emerald-100";
    }

    if (status === "WARNING") {
        return "bg-amber-50 text-amber-700 ring-amber-100";
    }

    if (status === "BLOCKED") {
        return "bg-rose-50 text-rose-700 ring-rose-100";
    }

    return "bg-slate-50 text-slate-700 ring-slate-100";
}