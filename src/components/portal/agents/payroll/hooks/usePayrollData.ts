export type UsePayrollDataInput = {
  tenantId?: string;
  onRerun?: () => void;
};

export type UsePayrollDataResult = {
  tenantId?: string;
  loading: boolean;
  error: string | null;
  refresh: () => void;
};

export function usePayrollData(
  input: UsePayrollDataInput,
): UsePayrollDataResult {
  const { tenantId, onRerun } = input;

  function refresh() {
    onRerun?.();
  }

  return {
    tenantId,
    loading: false,
    error: null,
    refresh,
  };
}