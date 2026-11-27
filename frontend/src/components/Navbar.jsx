import { useEffect, useState } from "react";
import { UserButton } from "@clerk/react";
import Menu from "./Menu";
import { FaChevronLeft, FaChevronRight, FaHeart } from "react-icons/fa6";
import { Link } from "react-router-dom";
import logo from "../assets/logo.png";

const Navbar = ({ account }) => {
  const [isCollapsed, setIsCollapsed] = useState(() =>
    window.matchMedia("(max-width: 767px)").matches,
  );

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 767px)");
    const syncCollapsedState = (event) => {
      setIsCollapsed(event.matches);
    };

    mobileQuery.addEventListener("change", syncCollapsedState);
    return () => mobileQuery.removeEventListener("change", syncCollapsedState);
  }, []);

  return (
    <aside
      aria-label="Menu lateral"
      className={`fixed inset-y-0 left-0 z-20 flex h-dvh shrink-0 flex-col overflow-hidden border-r border-[#eadfed] bg-white transition-[width] duration-300 ease-in-out md:static ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      <div className="flex h-24 items-center justify-center border-b border-[#f1eaf2] px-4">
        {isCollapsed ? (
          <div className="size-12 shrink-0 overflow-hidden" aria-hidden="true">
            <img
              src={logo}
              alt=""
              className="size-full origin-left scale-[2] object-cover object-left"
            />
          </div>
        ) : (
          <img
            src={logo}
            alt="Psych"
            className="h-12 w-52 object-cover"
          />
        )}
      </div>

      <nav
        id="sidebar-menu"
        className="min-h-0 flex-1 overflow-y-auto px-3 py-8"
      >
        <Menu isCollapsed={isCollapsed} />
      </nav>

      <div className="px-3 pb-5">
        {account?.planStatus === "trialing" && (
          <Link
            to="/assinatura"
            title={`${account.daysRemaining} dias restantes no período de avaliação`}
            className={`mb-3 block rounded-xl border ${
              account.daysRemaining <= 2
                ? "border-[#f0d8c2] bg-[#fff5eb]"
                : "border-[#e6d9e8] bg-[#faf5fb]"
            } ${isCollapsed ? "px-2 py-3 text-center" : "px-3 py-3"}`}
          >
            {isCollapsed ? (
              <span
                className={`text-sm font-bold ${
                  account.daysRemaining <= 2
                    ? "text-[#9a642f]"
                    : "text-[#765b78]"
                }`}
              >
                {account.daysRemaining}d
              </span>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#59475c]">
                    Avaliação gratuita
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      account.daysRemaining <= 2
                        ? "bg-[#f8dfc5] text-[#8a572a]"
                        : "bg-[#eadfea] text-[#765b78]"
                    }`}
                  >
                    {account.daysRemaining} dia
                    {account.daysRemaining === 1 ? "" : "s"}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-[#958896]">
                  {account.daysRemaining <= 2
                    ? "Restam poucas horas de avaliação."
                    : "Restantes para conhecer o Psych."}
                </p>
              </>
            )}
          </Link>
        )}
        <div
          className={`mb-3 flex min-h-12 items-center rounded-xl bg-[#fbf7fc] ${
            isCollapsed ? "justify-center" : "px-3"
          }`}
        >
          <UserButton
            showName={!isCollapsed}
            appearance={{
              elements: {
                userButtonBox: "w-full",
                userButtonOuterIdentifier: "text-[#4c354e] font-semibold",
              },
            }}
          />
        </div>
        {!isCollapsed && (
          <div className="mb-4 flex items-center gap-3 rounded-2xl bg-[#fbf7fc] px-3 py-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f2e4f4] text-[#754a78]">
              <FaHeart aria-hidden="true" className="text-sm" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#4c354e]">
                Um cuidado de cada vez
              </p>
              <p className="mt-0.5 text-[11px] text-[#927f94]">
                Seu espaço de acolhimento
              </p>
            </div>
          </div>
        )}
        <button
          type="button"
          aria-label={isCollapsed ? "Expandir menu" : "Recolher menu"}
          aria-expanded={!isCollapsed}
          onClick={() => setIsCollapsed((collapsed) => !collapsed)}
          className={`flex h-10 w-full items-center rounded-xl text-sm font-medium text-[#765b78] transition-colors hover:bg-[#f8f2f9] hover:text-[#4c354e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#94659a] ${
            isCollapsed ? "justify-center" : "justify-between px-3"
          }`}
        >
          {!isCollapsed && <span>Recolher menu</span>}
          {isCollapsed ? (
            <FaChevronRight aria-hidden="true" className="text-xs" />
          ) : (
            <FaChevronLeft aria-hidden="true" className="text-xs" />
          )}
        </button>
      </div>
    </aside>
  );
};

export default Navbar;
