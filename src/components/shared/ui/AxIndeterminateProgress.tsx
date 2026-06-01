"use client";

type Props = {
  label: string;
};

export default function AxIndeterminateProgress({
  label,
}: Props) {
  return (
    <div className="rounded-xl border border-blue-100 bg-blue-50 px-3 py-2">
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-blue-700">
        <span className="h-2 w-2 animate-pulse rounded-full bg-blue-600" />
        {label}
      </div>

      <div className="relative h-1.5 overflow-hidden rounded-full bg-blue-100">
        <div className="absolute inset-y-0 w-1/3 animate-[axProgressSlide_1.2s_linear_infinite] rounded-full bg-blue-600" />
      </div>

      <style jsx>{`
        @keyframes axProgressSlide {
          0% {
            transform: translateX(-120%);
          }

          100% {
            transform: translateX(420%);
          }
        }
      `}</style>
    </div>
  );
}