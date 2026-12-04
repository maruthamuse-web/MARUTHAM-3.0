import { Menu, Sprout, X } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function TopNav() {
  const location = useLocation();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = user?.role === "admin" || user?.role === "super_admin";

  const navLinks = [
    { label: "Home", to: "/" },
    { label: "Crop Doctor", to: "/crop-doctor" },
    { label: "Schemes", to: "/schemes" },
    { label: "Marketplace", to: "/marketplace" },
    { label: "AI Assistant", to: "/ai-assistant" },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E0EBE0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single clean brand wordmark */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-xl font-display font-bold tracking-tight text-[#14532D] whitespace-nowrap shrink-0"
        >
          <Sprout className="w-6 h-6 text-[#16A34A]" aria-hidden="true" />
          <span>MARUTHAM</span>
        </Link>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#374B3C]" aria-label="Primary navigation">
          {navLinks.map((link) => {
            const active = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? "text-[#14532D] border-[#16A34A] font-semibold"
                    : "border-transparent hover:text-[#14532D] hover:border-[#86EFAC]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <Link
            to={isAdmin ? "/console/dashboard" : "/farmer-auth"}
            className="px-4 py-2 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] flex items-center"
          >
            {isAdmin ? "Admin Console" : user ? "Farmer Account" : "Farmer Sign In"}
          </Link>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#14532D] hover:bg-[#EFF7F0]"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E0EBE0] bg-white px-4 py-4 space-y-2">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-3 rounded-lg text-base font-medium text-[#14532D] hover:bg-[#EFF7F0]"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-[#EEF4EE] grid grid-cols-2 gap-1.5">
            {[
              { label: "My Farm", to: "/my-farm" },
              { label: "Community", to: "/community" },
              { label: "Machinery", to: "/machinery" },
              { label: "Insurance", to: "/crop-insurance" },
              { label: "Livestock", to: "/livestock" },
              { label: "Post-Harvest", to: "/post-harvest" },
            ].map((extra) => (
              <Link
                key={extra.to}
                to={extra.to}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-xs font-medium text-[#374B3C] hover:bg-[#EFF7F0]"
              >
                {extra.label}
              </Link>
            ))}
          </div>
          <div className="pt-2 border-t border-[#E0EBE0] flex flex-col gap-2">
            <Link
              to="/farmer-auth"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-3 rounded-lg text-center font-medium bg-[#14532D] text-white"
            >
              {user ? `Account (${user.fullName})` : "Farmer Sign In"}
            </Link>
            <Link
              to="/console/login"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-center text-sm font-medium border border-[#CBD8CB] text-[#14532D]"
            >
              Administrator Login
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
