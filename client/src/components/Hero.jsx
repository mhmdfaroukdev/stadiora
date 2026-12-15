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
export default function Hero({ action, go }) {
  return (
    <div className="hero">
      <div className="photo" />
      <article>
        <small>WELCOME TO</small>
        <h2>CAIRO INTERNATIONAL</h2>
        <h1>STADIUM</h1>
        <em>A WORLD-CLASS STADIUM EXPERIENCE</em>
        <p dir="rtl">
          اكتشف استاد القاهرة الدولي، واختار مقعدك وشوف الملعب من مكانك.
        </p>
        <p>
          Explore Cairo International Stadium and find your perfect view before
          booking.
        </p>
        <div className="flex gap-3">
          {action("book", "Book Tickets", Ticket)}
          {action("tour", "Watch Stadium Tour", PlayCircle)}
        </div>
      </article>
      <button className="pill enter" onClick={() => go("map")}>
        ادخل الاستاد　|　Enter Stadium <ArrowRight />
      </button>
    </div>
  );
}
