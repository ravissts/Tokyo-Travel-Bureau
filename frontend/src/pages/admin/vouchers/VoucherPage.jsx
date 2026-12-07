import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import AdminHeader from "../../../components/layout/AdminHeader";
import AdminSidebar from "../../../components/layout/AdminSidebar";
import { buttonClass } from "../itinerary/ItineraryFields";

export const voucherPath = "/admin/e-vouchers";

export default function VoucherPage({ title, action, children }) {
  return (
    <div className="min-h-dvh bg-[#f3f7f9] lg:flex">
      <AdminSidebar dashboard />
      <div className="min-w-0 flex-1">
        <AdminHeader dashboard />
        <main className="mx-auto! grid w-full max-w-7xl gap-5 px-4! py-5! sm:gap-6 sm:px-6! sm:py-8! lg:px-8!">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight text-[#063d54] sm:text-3xl">{title}</h2>
            {action ?? <Link to={voucherPath} className={buttonClass}><ArrowLeft size={17} aria-hidden="true" /> Back to E-Vouchers</Link>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
