
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Map,
  Plane,
  Hotel,
  ArrowLeftRight,
  Utensils,
  MessageSquare,
  Bell,
  Settings,
  LogOut,
  ChevronRight,
  Users,
} from "lucide-react";

import logo from "../../assets/images/logo.jpg";
import bureauLogo from "../../assets/images/tokyo-travel-bureau-logo.png";


const menuItems = [
  {
    name: "Dashboard",
    path: "/admin/dashboard",
    icon: LayoutDashboard,
  },
   {
    name: "Clients",
    path: "/admin/clients",
    icon: Users,
  },
  {
    name: "Itineraries",
    path: "/admin/itineraries",
    icon: Map,
  },
  {
    name: "Tours",
    path: "/admin/tours",
    icon: Plane,
  },
  {
    name: "Hotels",
    path: "/admin/hotels",
    icon: Hotel,
  },
  {
    name: "Flights & Transportation",
    path: "/admin/transportations",
    icon: ArrowLeftRight,
  },
  {
    name: "Meal Plans",
    path: "/admin/meal-plans",
    icon: Utensils,
  },
 
  {
    name: "Enquiries",
    path: "/admin/enquiries",
    icon: MessageSquare,
  },
  {
    name: "Notifications",
    path: "/admin/notifications",
    icon: Bell,
  },
];


function AdminSidebar({ dashboard = false }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/admin/login");
  };

  return (
    <aside className={dashboard
      ? "flex min-w-0 flex-col border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:shrink-0 lg:self-start lg:border-r lg:border-b-0"
      : "flex h-screen w-64 shrink-0 flex-col border-r border-gray-200 bg-white"}>

      {/* Logo */}
      <div className={dashboard
        ? "flex min-h-16 items-center gap-3 border-b border-slate-100 px-4! sm:px-6! lg:min-h-20"
        : "flex h-20 items-center gap-3 border-b border-gray-100 px-5"}>
        <img
          src={dashboard ? bureauLogo : logo}
          alt={dashboard ? "Tokyo Travel Bureau" : "Tokio Travel Logo"}
          className={dashboard ? "h-auto w-44 max-w-full object-contain lg:w-48" : "h-12 w-12 rounded-lg object-contain"}
        />

        <div className={dashboard ? "hidden" : undefined}>
          <h2 className="text-lg font-bold text-[#073F52]">
            Tokio Travel
          </h2>
          <p className="text-xs text-gray-500">
            Admin Panel
          </p>
        </div>
      </div>

      {/* Navigation */}
      <div className={dashboard
        ? "min-w-0 flex-1 px-3! py-3! sm:px-5! lg:overflow-y-auto lg:px-4! lg:py-6!"
        : "flex-1 overflow-y-auto px-4 py-6"}>
        <p className={dashboard ? "sr-only lg:not-sr-only lg:mb-3! lg:px-3! lg:text-xs lg:font-semibold lg:uppercase lg:tracking-wider lg:text-slate-500" : "mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400"}>
          Main Menu
        </p>

        <nav aria-label="Admin navigation" className={dashboard ? "grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-1" : "space-y-2"}>
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `group flex items-center justify-between rounded-lg px-3 py-3 text-sm font-medium transition-all ${dashboard ? "min-h-11 gap-1 px-2! py-2! lg:px-3! lg:py-3!" : ""} ${
                    isActive
                      ? "bg-[#073F52] text-white shadow-md"
                      : "text-gray-600 hover:bg-orange-50 hover:text-[#F47721]"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <Icon size={19} className="shrink-0" aria-hidden="true" />
                      {item.name}
                    </span>

                    {isActive && <ChevronRight size={17} />}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Settings */}
        <p className={dashboard ? "sr-only lg:not-sr-only lg:mt-7! lg:mb-3! lg:px-3! lg:text-xs lg:font-semibold lg:uppercase lg:tracking-wider lg:text-slate-500" : "mb-4 mt-8 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400"}>
          Preferences
        </p>

        <NavLink
          to="/admin/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-all ${dashboard ? "min-h-11 gap-1 px-2! py-2! lg:px-3! lg:py-3!" : ""} ${
              isActive
                ? "bg-[#073F52] text-white"
                : "text-gray-600 hover:bg-orange-50 hover:text-[#F47721]"
            }`
          }
        >
          <Settings size={19} />
          Settings
        </NavLink>
      </div>

      {/* Logout */}
      <div className={dashboard ? "border-t border-slate-100 px-3! py-2! sm:px-5! lg:p-4!" : "border-t border-gray-100 p-4"}>
        <button
          onClick={handleLogout}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition hover:bg-red-50 ${dashboard ? "min-h-11 px-3! py-2! text-red-600" : "text-red-500"}`}
        >
          <LogOut size={19} />
          Logout
        </button>
      </div>

    </aside>
  );
}

export default AdminSidebar;
