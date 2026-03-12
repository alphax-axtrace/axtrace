// src/lib/claims/employeeDirectoryRepo.ts

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
    DynamoDBDocumentClient,
    GetCommand,
    PutCommand,
    ScanCommand,
} from "@aws-sdk/lib-dynamodb";

const ddb = DynamoDBDocumentClient.from(
    new DynamoDBClient({
        region: process.env.AX_AWS_REGION  || "ap-southeast-1",
    })
);

const TABLE =
    process.env.AX_CLAIMS_EMPLOYEE_DIRECTORY_TABLE || "CLAIMS_EMPLOYEE_DIRECTORY";

export type EmployeeDirectoryItem = {
    phone: string;
    employeeId?: string | null;
    employeeName?: string | null;
    active?: boolean | null;
    updatedAt?: number | null;
};

function asString(value: unknown): string | null {
    if (value === null || value === undefined) return null;
    const s = String(value).trim();
    return s || null;
}

function asBoolean(value: unknown): boolean | null {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
        const s = value.trim().toLowerCase();
        if (s === "true") return true;
        if (s === "false") return false;
    }
    return null;
}

function asNumber(value: unknown): number | null {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string") {
        const s = value.trim();
        if (!s) return null;
        const n = Number(s);
        return Number.isFinite(n) ? n : null;
    }
    return null;
}

function normalizePhone(phone: string): string {
    return String(phone ?? "").trim().toLowerCase();
}

function mapItem(raw: any): EmployeeDirectoryItem | null {
    const phone = asString(raw?.phone);
    if (!phone) return null;

    return {
        phone,
        employeeId: asString(raw?.employeeId),
        employeeName: asString(raw?.employeeName),
        active: asBoolean(raw?.active) ?? true,
        updatedAt: asNumber(raw?.updatedAt),
    };
}

export async function listEmployeeDirectory(): Promise<EmployeeDirectoryItem[]> {
    const resp = await ddb.send(
        new ScanCommand({
            TableName: TABLE,
        })
    );

    const itemsRaw = Array.isArray(resp.Items) ? resp.Items : [];
    const items = itemsRaw
        .map(mapItem)
        .filter((x): x is EmployeeDirectoryItem => !!x);

    items.sort((a, b) => {
        const an = a.employeeName?.toLowerCase() ?? "";
        const bn = b.employeeName?.toLowerCase() ?? "";
        if (an !== bn) return an.localeCompare(bn);
        return a.phone.localeCompare(b.phone);
    });

    return items;
}

export async function getEmployeeDirectoryByPhone(
    phone: string
): Promise<EmployeeDirectoryItem | null> {
    const key = normalizePhone(phone);
    if (!key) return null;

    const resp = await ddb.send(
        new GetCommand({
            TableName: TABLE,
            Key: { phone: key },
        })
    );

    return mapItem(resp.Item);
}

export async function upsertEmployeeDirectory(input: {
    phone: string;
    employeeId?: string | null;
    employeeName?: string | null;
    active?: boolean | null;
}): Promise<EmployeeDirectoryItem> {
    const phone = normalizePhone(input.phone);
    if (!phone) {
        throw new Error("phone is required");
    }

    const item: EmployeeDirectoryItem = {
        phone,
        employeeId: asString(input.employeeId),
        employeeName: asString(input.employeeName),
        active: input.active ?? true,
        updatedAt: Math.floor(Date.now() / 1000),
    };

    await ddb.send(
        new PutCommand({
            TableName: TABLE,
            Item: item,
        })
    );

    return item;
}