import { NavLink } from "react-router-dom";
import {
  FaCalendarDays,
  FaHouse,
  FaUserGroup,
  FaFileLines,
  FaClipboardQuestion,
  FaWallet,
  FaChartPie,
} from "react-icons/fa6";

const menuGroups = [
  {
    label: "Consultório",
    items: [
      { label: "Visão Geral", icon: FaHouse, to: "/" },
      { label: "Pacientes", icon: FaUserGroup, to: "/pacientes" },
      { label: "Calendário", icon: FaCalendarDays, to: "/calendario" },
    ],
  },
  {
    label: "Clínico",
    items: [
      { label: "Modelos clínicos", icon: FaFileLines, to: "/modelos" },
      {
        label: "Modelos de anamnese",
        icon: FaClipboardQuestion,
        to: "/modelos-anamnese",
      },
    ],
  },
  {
    label: "Gestão",
    items: [
      { label: "Relatórios", icon: FaChartPie, to: "/relatorios" },
      { label: "Financeiro", icon: FaWallet, to: "/financeiro" },
    ],
  },
];

const Menu = ({ isCollapsed }) => {
  return (
    <div>
      {menuGroups.map((group, groupIndex) => (
        <div
          key={group.label}
          className={groupIndex > 0 ? "mt-6 border-t border-[#f3eef3] pt-5" : ""}
        >
          {!isCollapsed && (
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#a18da3]">
              {group.label}
            </p>
          )}
          <ul className="flex flex-col gap-2">
            {group.items.map(({ label, icon: Icon, to }) => (
              <li key={label}>
              <NavLink
                to={to}
                end={to === "/"}
                title={isCollapsed ? label : undefined}
                className={({ isActive }) =>
                  `group flex h-12 w-full items-center rounded-xl px-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#94659a] ${
                    isCollapsed ? "justify-center" : "gap-3"
                  } ${
                    isActive
                      ? "bg-[#f4eaf5] font-semibold text-[#603d63]"
                      : "font-medium text-[#77677a] hover:bg-[#faf6fb] hover:text-[#603d63]"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      aria-hidden="true"
                      className={`shrink-0 text-base ${
                        isActive
                          ? "text-[#86598a]"
                          : "text-[#a38da5] group-hover:text-[#86598a]"
                      }`}
                    />
                    <span className={isCollapsed ? "sr-only" : ""}>{label}</span>
                    {isActive && !isCollapsed && (
                      <span className="ml-auto size-1.5 rounded-full bg-[#9a6b9e]" />
                    )}
                  </>
                )}
              </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};

export default Menu;
