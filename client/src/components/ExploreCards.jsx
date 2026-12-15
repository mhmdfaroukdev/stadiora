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
export default function ExploreCards({ cards, go }) {
  return (
    <section className="cards grid grid-cols-1 md:grid-cols-3 gap-4">
      {cards.map(([a, t, d, e, k], i) => (
        <button className={"card c" + i} key={k} onClick={() => go(k)}>
          <h3>
            {a}
            <br />
            {t}
          </h3>
          <p dir="rtl">{d}</p>
          <p>{e}</p>
          <ArrowRight />
        </button>
      ))}
    </section>
  );
}
