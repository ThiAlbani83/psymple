import { useEffect, useState } from "react";
import { UserButton } from "@clerk/react";
import Menu from "./Menu";
import {
  FaBell,
  FaChevronLeft,
  FaChevronRight,
  FaFileContract,
  FaShieldHalved,
} from "react-icons/fa6";
import { Link } from "react-router-dom";
import logo from "../assets/logo.png";

const Navbar = ({ account, onOpenAlerts }) => {
  const hasUnlimitedTrial = account?.isUnlimitedTrial === true;
  const [isCollapsed, setIsCollapsed] = useState(() =>
    window.matchMedia("(max-width: 767px)").matches,
  );
  const [unreadAlerts, setUnreadAlerts] = useState(0);

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 767px)");
    const syncCollapsedState = (event) => {
      setIsCollapsed(event.matches);
    };

    mobileQuery.addEventListener("change", syncCollapsedState);
    return () => mobileQuery.removeEventListener("change", syncCollapsedState);
  }, []);

  useEffect(() => {
    const updateCount = (event) => setUnreadAlerts(event.detail || 0);
    window.addEventListener("psych-alerts-count", updateCount);
    return () => window.removeEventListener("psych-alerts-count", updateCount);
  }, []);

  return (
    <aside
      aria-label="Menu lateral"
      className={`fixed inset-y-0 left-0 z-20 flex h-dvh shrink-0 flex-col overflow-hidden border-r border-[#eadfed] bg-white transition-[width] duration-300 ease-in-out md:static ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      <div
        className={`relative flex h-20 items-center border-b border-[#f1eaf2] ${
          isCollapsed ? "justify-center px-3" : "px-4 pr-12"
        }`}
      >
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
            alt="Psymple"
            className="h-12 w-52 object-cover"
          />
        )}
        <button
          type="button"
          aria-label={isCollapsed ? "Expandir menu" : "Recolher menu"}
          aria-expanded={!isCollapsed}
          title={isCollapsed ? "Expandir menu" : "Recolher menu"}
          onClick={() => setIsCollapsed((collapsed) => !collapsed)}
          className={`absolute top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#927b95] transition hover:bg-[#f8f2f9] hover:text-[#604963] ${
            isCollapsed ? "right-[-9px] shadow-sm" : "right-3"
          }`}
        >
          {isCollapsed ? (
            <FaChevronRight aria-hidden="true" className="text-xs" />
          ) : (
            <FaChevronLeft aria-hidden="true" className="text-xs" />
          )}
        </button>
      </div>

      <nav
        id="sidebar-menu"
        className="min-h-0 flex-1 px-3 py-5"
      >
        <Menu isCollapsed={isCollapsed} />
      </nav>

      <div className="border-t border-[#f3eef3] px-3 py-4">
        <button
          type="button"
          onClick={onOpenAlerts}
          title="Central de alertas"
          className={`relative mb-3 flex h-11 w-full items-center rounded-xl font-medium text-[#765b78] transition hover:bg-[#faf7fb] ${
            isCollapsed ? "justify-center" : "gap-3 px-3"
          }`}
        >
          <FaBell aria-hidden="true" />
          {!isCollapsed && <span className="text-sm">Alertas</span>}
          {unreadAlerts > 0 && (
            <span className="ml-auto flex size-5 items-center justify-center rounded-full bg-[#b86b88] text-[10px] font-bold text-white">
              {Math.min(unreadAlerts, 99)}
            </span>
          )}
        </button>
        {account?.planStatus === "trialing" && (
          <Link
            to="/assinatura"
            title={
              hasUnlimitedTrial
                ? "Acesso de avaliação sem prazo"
                : `${account.daysRemaining} dias restantes no período de avaliação`
            }
            className={`mb-3 block rounded-xl border ${
              !hasUnlimitedTrial && account.daysRemaining <= 2
                ? "border-[#f0d8c2] bg-[#fff5eb]"
                : "border-[#e6d9e8] bg-[#faf5fb]"
            } ${isCollapsed ? "px-2 py-3 text-center" : "px-3 py-3"}`}
          >
            {isCollapsed ? (
              <span
                className={`text-sm font-bold ${
                  !hasUnlimitedTrial && account.daysRemaining <= 2
                    ? "text-[#9a642f]"
                    : "text-[#765b78]"
                }`}
              >
                {hasUnlimitedTrial ? "∞" : `${account.daysRemaining}d`}
              </span>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#59475c]">
                    Avaliação gratuita
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      !hasUnlimitedTrial && account.daysRemaining <= 2
                        ? "bg-[#f8dfc5] text-[#8a572a]"
                        : "bg-[#eadfea] text-[#765b78]"
                    }`}
                  >
                    {hasUnlimitedTrial
                      ? "Sem prazo"
                      : `${account.daysRemaining} dia${
                          account.daysRemaining === 1 ? "" : "s"
                        }`}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-[#958896]">
                  {hasUnlimitedTrial
                    ? "Seu acesso de avaliação não expira."
                    : account.daysRemaining <= 2
                    ? "Restam poucas horas de avaliação."
                    : "Restantes para conhecer o Psymple."}
                </p>
              </>
            )}
          </Link>
        )}
        <div
          className={`flex min-h-12 items-center rounded-xl bg-[#fbf7fc] ${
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
        {isCollapsed ? (
          <div className="mt-2 flex justify-center gap-1">
            <Link
              to="/termos-de-uso"
              title="Termos de Uso"
              aria-label="Termos de Uso"
              className="flex size-8 items-center justify-center rounded-lg text-[#a092a2] transition hover:bg-[#faf7fb] hover:text-[#765b78]"
            >
              <FaFileContract aria-hidden="true" className="text-xs" />
            </Link>
            <Link
              to="/politica-de-privacidade"
              title="Política de Privacidade"
              aria-label="Política de Privacidade"
              className="flex size-8 items-center justify-center rounded-lg text-[#a092a2] transition hover:bg-[#faf7fb] hover:text-[#765b78]"
            >
              <FaShieldHalved aria-hidden="true" className="text-xs" />
            </Link>
          </div>
        ) : (
          <nav
            aria-label="Documentos legais"
            className="mt-3 flex items-center justify-center gap-2 text-[10px] font-medium text-[#a092a2]"
          >
            <Link
              to="/termos-de-uso"
              className="transition hover:text-[#765b78] hover:underline hover:underline-offset-2"
            >
              Termos de Uso
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              to="/politica-de-privacidade"
              className="transition hover:text-[#765b78] hover:underline hover:underline-offset-2"
            >
              Privacidade
            </Link>
          </nav>
        )}
      </div>
    </aside>
  );
};

export default Navbar;
