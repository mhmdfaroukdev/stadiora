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
export default function Intro({ intro }) {
  return (
    intro && (
      <div className="cinema" aria-hidden="true">
        <div className="sweep" />
        <div className="orbit">
          <i />
          <i />
          <i />
        </div>
        <div className="embers">
          {Array.from({ length: 22 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 100) + "%",
                bottom: ((i * 11) % 60) + "%",
                animationDelay: i * 0.055 + "s",
              }}
            />
          ))}
        </div>
        <div className="word">
          <small>CAIRO INTERNATIONAL</small>
          <b>
            STADIUM <i>360°</i>
          </b>
          <span>استاد القاهرة الدولي</span>
        </div>
      </div>
    )
  );
}
