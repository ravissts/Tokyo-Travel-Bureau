import { ArrowUpRight, Users } from "lucide-react";
import { Link } from "react-router-dom";
import AdminSidebar from "../../components/layout/AdminSidebar";
import AdminHeader from "../../components/layout/AdminHeader";

function AdminDashboard() {
  return (
    <div className="min-h-dvh bg-[#f3f7f9] lg:flex">
      <AdminSidebar dashboard />

      <div className="min-w-0 flex-1">
        <AdminHeader dashboard />

        <main className="mx-auto! grid w-full max-w-6xl gap-5 px-4! py-5! sm:gap-7 sm:px-6! sm:py-8! lg:px-8!">
          <section
            aria-labelledby="dashboard-overview"
            className="overflow-hidden rounded-2xl border border-[#063d54]/15 bg-[#063d54] p-5! text-white shadow-sm sm:p-8! lg:p-10!"
          >
            <div aria-hidden="true" className="mb-4! h-1 w-10 rounded-full bg-[#FFB539]" />
            <h2 id="dashboard-overview" className="text-2xl leading-tight font-bold tracking-tight sm:text-4xl">
              Dashboard overview
            </h2>
            <p className="mt-2! max-w-xl text-sm leading-6 text-[#E9F6F9] sm:text-base">
              Monitor your travel business from one place.
            </p>
          </section>

          <section aria-labelledby="dashboard-shortcuts">
            <h2 id="dashboard-shortcuts" className="mb-3! text-lg font-semibold tracking-tight text-[#063d54]">
              Quick access
            </h2>
            <Link
              to="/admin/clients"
              className="group flex w-full max-w-lg items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4! shadow-sm transition-colors hover:border-[#063d54]/40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#063d54] sm:gap-4 sm:p-5!"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#E9F6F9] text-[#063d54]">
                <Users size={20} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-[#063d54]">Clients</span>
                <span className="block text-sm leading-5 text-slate-600">View and manage client records</span>
              </span>
              <ArrowUpRight size={18} className="shrink-0 text-slate-500 group-hover:text-[#063d54]" aria-hidden="true" />
            </Link>
          </section>
        </main>
      </div>
    </div>
  );
}

export default AdminDashboard;
