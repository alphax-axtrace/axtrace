import { formatFinanceRaw } from "../selectors";

type Props = {
  missingDocuments: string[];
  requiredDocuments: string[];
  t: (key: string) => string;
};

function normalize(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

export default function FinanceRequiredDocumentsChecklist({
  missingDocuments,
  requiredDocuments,
  t,
}: Props) {
  if (requiredDocuments.length === 0) {
    return null;
  }

  const missingSet = new Set(
    missingDocuments.map(normalize),
  );

  return (
    <div
      className={[
        "rounded-2xl border px-4 py-3",
        missingDocuments.length > 0
          ? "border-amber-200 bg-amber-50"
          : "border-emerald-200 bg-emerald-50",
      ].join(" ")}
    >
      <div className="text-sm font-bold text-slate-900">
        {t("finance.validation.requiredBeforeSubmission")}
      </div>

      <div className="mt-2 space-y-1">
        {requiredDocuments.map((requiredDocument) => {
          const missing = missingSet.has(
            normalize(requiredDocument),
          );

          return (
            <div
              key={requiredDocument}
              className="flex items-center gap-2 text-sm"
            >
              <span>{missing ? "❌" : "✅"}</span>

              <span
                className={
                  missing
                    ? "font-semibold text-amber-800"
                    : "font-semibold text-emerald-800"
                }
              >
                {normalize(requiredDocument) === "invoice"
                  ? t("finance.validation.invoiceDocumentRequired")
                  : formatFinanceRaw(requiredDocument)}
              </span>
            </div>
          );
        })}
      </div>

      {missingDocuments.length > 0 ? (
        <div className="mt-2 text-xs font-medium text-amber-800">
          {t("finance.validation.uploadRequiredDocuments")}
        </div>
      ) : null}
    </div>
  );
}