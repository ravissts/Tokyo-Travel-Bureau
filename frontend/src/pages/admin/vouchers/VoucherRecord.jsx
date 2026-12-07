import { useEffect, useState } from "react";
import { getVoucher } from "../../../services/voucherService";

export default function VoucherRecord({ id, children }) {
  const [result, setResult] = useState(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getVoucher(id, controller.signal).then((data) => {
      if (!controller.signal.aborted) setResult({ id, retry, data });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ id, retry, error: error.response?.data?.message || "Unable to load voucher details." });
    });
    return () => controller.abort();
  }, [id, retry]);

  const current = result?.id === id && result?.retry === retry ? result : null;
  if (!current) return <p role="status" className="rounded-2xl border border-slate-200 bg-white py-10! text-center text-sm text-slate-600">Loading voucher details...</p>;
  if (current.data) return children(current.data);
  return (
    <div className="rounded-2xl border border-red-200 bg-white px-4! py-8! text-center">
      <p role="alert" className="text-sm text-red-700">{current.error}</p>
      <button type="button" onClick={() => setRetry(retry + 1)} className="mt-3! text-sm font-semibold text-[#063d54] underline">Try Again</button>
    </div>
  );
}
