import { useState } from "react";
import { FileDown } from "lucide-react";
import { getVoucher } from "../../../services/voucherService";
import logo from "../../../assets/images/tokyo-travel-bureau-logo.png";
import { buttonClass } from "../itinerary/ItineraryFields";

export default function VoucherDownload({ id, onError }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const reportError = onError ?? setError;

  async function download() {
    setBusy(true);
    reportError("");
    try {
      const [{ voucher }, { buildVoucherPdf }, response] = await Promise.all([
        getVoucher(id), import("./voucherPdf"), fetch(logo),
      ]);
      if (!response.ok) throw new Error("Unable to load the bureau logo.");
      const image = new Uint8Array(await response.arrayBuffer());
      const pdf = buildVoucherPdf(voucher, image);
      pdf.save(voucher.voucherNumber + ".pdf");
    } catch (requestError) {
      reportError(requestError.response?.data?.message || "Unable to download the voucher PDF.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={buttonClass} onClick={download} disabled={busy} aria-busy={busy}>
        <FileDown size={16} aria-hidden="true" /> {busy ? "Downloading..." : "Download PDF"}
      </button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </>
  );
}
