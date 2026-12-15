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
export default function SeatList({ seats, go, action, saved }) {
  return (
    <>
      <p>اختار كرسي من الخريطة أو ارجع مباشرة لمقعد سبق وجرّبته.</p>
      {seats.map((k) => (
        <div className="record" key={k}>
          <span>
            قطاع {k.split("-")[0]} · صف {k.split("-")[1]} · كرسي{" "}
            {k.split("-")[2]} {saved().includes(k) ? "★" : ""}
          </span>
          <button onClick={() => go("map", k)}>معاينة المقعد</button>
          <button onClick={() => go("live", k)}>LIVE</button>
        </div>
      ))}
      {action("map", "اختيار مقعد جديد", Armchair)}
    </>
  );
}
