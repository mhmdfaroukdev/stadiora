import React from "react";
import {
  House,
  Compass,
  Ticket,
  Armchair,
  Star,
  Info,
  Search,
  Sun,
  Moon,
  UserRound,
  ArrowRight,
  CalendarDays,
  Users,
  MapPin,
  Layers,
  PlayCircle,
  X,
  Menu,
  Radio,
  ChevronDown,
  Landmark,
} from "lucide-react";
export default function Navbar({ go, menu, expand, day, toggle, nav }) {
  return (
    <nav className="glass flex items-center justify-between">
      <button
        className="brand"
        aria-label="الرئيسية"
        onClick={() => go("home")}
      >
        <svg
          viewBox="0 0 72 40"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <ellipse cx="36" cy="17" rx="33" ry="12" />
          <ellipse cx="36" cy="17" rx="24" ry="8" />
          <path d="M3 17v7a33 12 0 0 0 66 0v-7M12 25v7m10-4v7m14-6v7m14-8v7m10-10v7" />
        </svg>
        STADIUM 360
      </button>
      <div className={"links " + (menu ? "open" : "")}>
        {nav.map(([I, a, e, k]) => (
          <button key={k} className={k} onClick={() => go(k)}>
            <I />
            {a && <span>{a} | </span>}
            {e}
          </button>
        ))}
      </div>
      <button aria-label="بحث" title="بحث  /" onClick={() => go("search")}>
        <Search />
      </button>
      <button
        className="mode"
        aria-label="تبديل الإضاءة"
        onClick={() => {
          localStorage.day = day ? "0" : "1";
          toggle(!day);
        }}
      >
        {day ? <Sun /> : <Moon />}
      </button>
      <button aria-label="محفوظاتي" onClick={() => go("profile")}>
        <UserRound />
      </button>
      <button
        className="hamb"
        aria-label="القائمة"
        aria-expanded={menu}
        onClick={() => expand(!menu)}
      >
        <Menu />
      </button>
    </nav>
  );
}
