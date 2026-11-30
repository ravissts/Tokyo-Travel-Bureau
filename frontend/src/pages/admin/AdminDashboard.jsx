import { ArrowRight, ArrowUpRight, BusFront, Hotel, Map, Plus, Users, Utensils } from "lucide-react";
import { Link } from "react-router-dom";
import AdminSidebar from "../../components/layout/AdminSidebar";
import AdminHeader from "../../components/layout/AdminHeader";

const shortcuts = [
  { name: "Itineraries", description: "View, edit, and organize trip plans.", to: "/admin/itineraries", icon: Map },
  { name: "Clients", description: "Manage client profiles and contact details.", to: "/admin/clients", icon: Users },
  { name: "Hotels", description: "Manage hotel records and property details.", to: "/admin/hotels", icon: Hotel },
  { name: "Transportation", description: "Manage transport options and transfer details.", to: "/admin/transportations", icon: BusFront },
  { name: "Meal Plans", description: "Manage meal options for your trips.", to: "/admin/meal-plans", icon: Utensils },
];

const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0e6075]";

function AdminDashboard() {
  return (
    <div className="min-h-dvh bg-[#f5f7f9] font-sans text-slate-900 lg:flex">
      <AdminSidebar dashboard />

      <div className="min-w-0 flex-1">
        <AdminHeader dashboard />

        <main className="mx-auto! grid w-full max-w-7xl gap-7 px-4! py-6! sm:gap-9 sm:px-6! sm:py-9! lg:px-9! lg:py-11!">
          <section aria-labelledby="dashboard-overview" className="grid gap-5">
            <div>
              <h2 id="dashboard-overview" className="text-3xl leading-[1.12] font-semibold tracking-[-0.035em] text-[#09384a] sm:text-4xl">
                Dashboard
              </h2>
              <p className="mt-2! text-sm leading-6 text-slate-600 sm:text-base">
                Manage itineraries, clients, and trip services.
              </p>
            </div>

            <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-[#12475b] bg-[#0b3c50] px-5! py-6! text-white sm:flex-row sm:items-center sm:px-7! sm:py-7!">
              <div className="flex min-w-0 items-start gap-4 sm:items-center">
                <span className="hidden size-12 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10 text-[#cfebf2] sm:grid">
                  <Map size={22} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-xl leading-tight font-semibold tracking-tight">Plan an itinerary</h3>
                  <p className="mt-1.5! text-sm leading-6 text-[#d9eaf0]">Build a trip with day-by-day details and photos.</p>
                </div>
              </div>
              <Link to="/admin/itineraries/create"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-4! py-2.5! text-sm font-semibold text-[#0b3c50] transition-colors hover:bg-[#e7f4f7] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                <Plus size={17} aria-hidden="true" /> Add Itinerary
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </section>

          <section aria-labelledby="dashboard-shortcuts">
            <h2 id="dashboard-shortcuts" className="mb-3! text-lg leading-tight font-semibold tracking-tight text-[#09384a] sm:mb-4! sm:text-xl">
              Quick access
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              {shortcuts.map(({ name, description, to, icon: Icon }) => (
                <Link key={to} to={to}
                  className={"group grid min-w-0 grid-cols-[auto_1fr_auto] items-start gap-3 rounded-xl border border-slate-200 bg-white p-4! shadow-sm transition-colors hover:border-[#2b7486]/55 hover:bg-[#fbfdfe] sm:p-5! " + focus}>
                  <span className="grid size-10 place-items-center rounded-lg bg-[#e9f4f7] text-[#0b5066]">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.9375rem] leading-5 font-semibold tracking-tight text-[#09384a]">{name}</span>
                    <span className="mt-1! block text-sm leading-5.5 text-slate-600">{description}</span>
                  </span>
                  <ArrowUpRight size={16} className="mt-0.5! text-slate-500 transition-colors group-hover:text-[#0b5066]" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default AdminDashboard;
