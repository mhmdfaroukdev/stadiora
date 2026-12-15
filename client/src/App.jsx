import {backTap} from './stadium/back'
import React, { useState as state, useEffect, useRef } from "react";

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
const area = [
    "الدرجة الأولى",
    "الدرجة الثانية",
    "خلف المرمى الأيمن",
    "خلف المرمى الأيسر",
    "المنحنى",
  ],
  tiers = ["المدرج السفلي", "المدرج العلوي"];
const saved = () => JSON.parse(localStorage.getItem("cairo.saved") || "[]");
const cards = [
  [
    "الملعب التفاعلي",
    "Interactive Stadium",
    "استكشف المدرجات واختر مكانك من خريطة الاستاد.",
    "Explore the stadium in 3D.",
    "map",
  ],
  [
    "استكشف المقاعد",
    "Explore Seats",
    "شاهد الملعب من مقعدك قبل اختيار مكانك.",
    "Preview your seat view.",
    "seat",
  ],
  [
    "تجربة الملعب الحية",
    "Stadium LIVE",
    "جرّب الإضاءة المحسّنة من قلب المدرجات.",
    "Discover the LIVE experience.",
    "live",
  ],
];
const fields = [
  [CalendarDays, "date", "تاريخ الزيارة | Select Date"],
  [Users, "count", "عدد التذاكر | Tickets", [1, 2, 3, 4, 5, 6, 7, 8]],
  [MapPin, "area", "اختر المنطقة | Area", area],
  [Layers, "tier", "فئة المقاعد | Category", tiers],
];
const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Africa/Cairo" });
function Month({ value, choose }) {
  const [offset, shift] = state(0),
    start = today(),
    [y, m] = (value || start).split("-").map(Number);
  const first = new Date(y, m - 1 + offset, 1, 12),
    length = new Date(y, m + offset, 0).getDate();
  const key = first.toLocaleDateString("sv-SE").slice(0, 7);
  return (
    <>
      <div className="month">
        <button
          aria-label="الشهر السابق"
          disabled={key <= start.slice(0, 7)}
          onClick={() => shift(offset - 1)}
        >
          ‹
        </button>
        <b>
          {first.toLocaleDateString("ar-EG-u-nu-latn", {
            month: "long",
            year: "numeric",
          })}
        </b>
        <button aria-label="الشهر التالي" onClick={() => shift(offset + 1)}>
          ›
        </button>
      </div>
      <div className="days" key={key}>
        {["أحد", "إثن", "ثلا", "أرب", "خمي", "جمع", "سبت"].map((x) => (
          <small key={x}>{x}</small>
        ))}
        {Array.from({ length }, (_, i) => {
          const d = key + "-" + String(i + 1).padStart(2, "0");
          return (
            <button
              key={d}
              style={i ? {} : { gridColumnStart: first.getDay() + 1 }}
              disabled={d < start}
              aria-label={d}
              aria-pressed={value === d}
              data-today={d === start}
              onClick={() => choose(d)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="month">
        <button onClick={() => choose("")}>مسح</button>
        <button onClick={() => choose(start)}>اليوم</button>
      </div>
    </>
  );
}
function Field({
  def: [Icon, k, title, options],
  value,
  update,
  active,
  open,
  anchor,
}) {
  const ref = useRef(),
    visible = active === k;
  const choose = (v) => {
    update(k, v);
    open("");
    ref.current.querySelector("button").focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!visible) return;
    const outside = (e) => {
      if (!ref.current.contains(e.target)) open("");
    };
    const close = (e) => {
      if (e.key === "Escape") {
        open("");
        ref.current.querySelector("button").focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", close);
    const panel = ref.current.lastElementChild;
    if (panel.getBoundingClientRect().top < 6) panel.classList.add("below");
    panel.scrollIntoView({ block: "nearest", behavior: "instant" });
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", close);
    };
  }, [visible]);
  return (
    <div ref={ref} className={"field " + k}>
      <button
        ref={anchor}
        className="trigger"
        aria-expanded={visible}
        onClick={() => open(visible ? "" : k)}
      >
        <Icon />
        {value
          ? k === "count"
            ? value +
              (value === "1" ? " تذكرة" : value === "2" ? " تذكرتان" : " تذاكر")
            : value
          : title}
        <ChevronDown />
      </button>
      {visible && (
        <div className="pick" role="group" aria-label={title}>
          {k === "date" ? (
            <Month value={value} choose={choose} />
          ) : (
            <div className="choices">
              {options.map((v, i) => (
                <button
                  style={{ "--n": i }}
                  key={v}
                  aria-pressed={String(v) === String(value)}
                  onClick={() => choose(String(v))}
                >
                  {v}
                </button>
              ))}
              <button className="clear" onClick={() => choose("")}>
                مسح الاختيار
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
function sparks(e) {
  const el = e.target.closest("button");
  if (!el || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 6; i++) {
    const p = document.createElement("i"),
      a = (i * Math.PI) / 3;
    p.className = "spark";
    p.style.left = (e.clientX || r.x + r.width / 2) + "px";
    p.style.top = (e.clientY || r.y + r.height / 2) + "px";
    (el.closest("dialog") || document.body).append(p);
    p.animate(
      [
        { opacity: 1, transform: "scale(.3)" },
        {
          opacity: 0,
          transform:
            "translate(" +
            Math.cos(a) * 36 +
            "px," +
            Math.sin(a) * 32 +
            "px) scale(1.3)",
        },
      ],
      { duration: 390 + i * 28, easing: "ease-out" },
    ).onfinish = () => p.remove();
  }
}

export default function App() {
  const [day, toggle] = state(localStorage.day === "1"),
    [intro, show] = state(
      !document.referrer.includes("/cairo/") &&
        performance.getEntriesByType("navigation")[0]?.type !== "back_forward",
    ),
    [page, set] = state(""),
    [menu, expand] = state(false),
    [query, search] = state(""),
    [filters, change] = state(JSON.parse(sessionStorage.filters || "{}")),
    [events, result] = state(null);
  const dlg = useRef(),
    date = useRef(),
    [active, open] = state("");
  useEffect(() => {
    document.addEventListener("click", sparks);
    return () => document.removeEventListener("click", sparks);
  }, []);
  useEffect(() => {
    if (intro) {
      let t = setTimeout(
        () => show(false),
        matchMedia("(prefers-reduced-motion:reduce)").matches ? 300 : 3300,
      );
      return () => clearTimeout(t);
    }
  }, [intro]);
  useEffect(() => {
    if (page) dlg.current.showModal();
    else dlg.current.close();
  }, [page]);
  useEffect(() => {
    function keys(e) {
      if (e.key === "Escape") expand(false);
      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !page &&
        !intro &&
        !e.target.matches("input,textarea,[contenteditable]")
      ) {
        e.preventDefault();
        go("search");
      }
    }
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [page, intro]);

  const update = (k, v) => {
    let next = { ...filters, [k]: v };
    change(next);
    sessionStorage.filters = JSON.stringify(next);
  };
  const trail=useRef([])
  useEffect(()=>{
    const restore=()=>{
      document.body.classList.remove('toMap','toLive')
      const previous=history.state
      if(previous?.page && previous.page!=='results'){
        trail.current=previous.trail||[]
        set(previous.page)
      }
      history.replaceState(null,'')
    }
    if(performance.getEntriesByType('navigation')[0]?.type==='back_forward')restore()
    window.addEventListener('pageshow',restore)
    return ()=>window.removeEventListener('pageshow',restore)
  },[])
  function closeAll(){trail.current=[];set("")}
  function backPage(){set(trail.current.pop()||"")}
  function go(type, key = "") {
    if(!page||type==="home"||type==="book")trail.current=[]
    else if(page!==type&&!["live","map","pitch","drone"].includes(type))trail.current.push(page)
    if(["live","map","pitch","drone"].includes(type)){
      history.replaceState({page,trail:trail.current},'')
    }
    expand(false);
    show(false);
    if (type === "home") {
      set("");
      window.scrollTo(0, 0);
      return;
    }
    open("");
    if (type === "book") {
      dlg.current.close();
      set("");
      date.current.focus({ preventScroll: true });
      open("date");
      return;
    }
    if (type === "drone" || type === "pitch") {
      location.assign("cairo/?live=1&view=" + type + (day ? "" : "#night"));
      return;
    }
    if (type === "map" || type === "live") {
      let q = new URLSearchParams();
      if (type === "live") q.set("live", "1");
      if (key) q.set("seat", key);
      else for (let k of ["area", "tier"]) if (filters[k]) q.set(k, filters[k]);
      document.body.classList.add(type === "live" ? "toLive" : "toMap");
      setTimeout(
        () => {
          location.assign("cairo/?" + q + (day ? "" : "#night"));
          setTimeout(
            () => document.body.classList.remove("toMap", "toLive"),
            600,
          );
        },
        matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 240,
      );
      return;
    }
    set(type);
  }
  const nav = [
    [House, "الرئيسية", "Home", "home"],
    [Compass, "استكشف الملعب", "Explore Stadium", "map"],
    [Ticket, "احجز التذاكر", "Book Tickets", "book"],
    [Armchair, "عرض المقاعد", "Seat View", "seat"],
    [Star, "التجارب", "Experiences", "exp"],
    [Radio, "", "LIVE", "live"],
    [Info, "معلومات", "Info", "info"],
  ];
  const action = (name, txt, Icon = ArrowRight) => (
    <button className="pill" onClick={() => go(name)}>
      <Icon />
      {txt}
    </button>
  );
  const find = async () => {
    go("results");
    result(null);
    try {
      const r = await fetch("/api/events?" + new URLSearchParams(filters));
      if (!r.ok) throw Error();
      result(await r.json());
    } catch {
      result(false);
    }
  };
  const last = localStorage.lastSeat,
    seats = [...new Set([last, ...saved()].filter(Boolean))];
  const preview = (
    <SeatList seats={seats} go={go} action={action} saved={saved} />
  );
  return (
    <main className={day ? "day" : ""}>
      <Intro intro={intro} />
      <div className={intro ? "waiting" : "present"} inert={intro}>
        <Navbar
          go={go}
          menu={menu}
          expand={expand}
          day={day}
          toggle={toggle}
          nav={nav}
        />

        <Hero action={action} go={go} />
        <section className="glass filters">
          {fields.map((d) => (
            <Field
              key={d[1]}
              def={d}
              value={filters[d[1]]}
              update={update}
              active={active}
              open={open}
              anchor={d[1] === "date" ? date : undefined}
            />
          ))}
          <button className="pill red" onClick={find}>
            <Search />
            ابحث عن التذاكر | Find Tickets
            <ArrowRight />
          </button>
        </section>
        <ExploreCards cards={cards} go={go} />
      </div>
      <dialog
        data-page={page}
        ref={dlg}
        dir="rtl"
        onCancel={()=>closeAll()}
        onClick={(e) => {
          if (e.target === dlg.current) closeAll();
        }}
      >
        <section>
          <button aria-label="إغلاق" onClick={closeAll}>
            <X />
          </button>
          <button type="button" className="s360back" onClick={e=>backTap(e.currentTarget,backPage)}>رجوع</button>
          <h2>
            {
              {
                seat: "رؤية مميزة",
                profile: "مقاعدك على الجهاز",
                tour: "جولة في الاستاد",
                exp: "التجارب المميزة",
                info: "عن التجربة",
                results: "نتائج البحث",
                search: "البحث",
              }[page]
            }
          </h2>
          {(page === "seat" || page === "profile") && preview}
          {page === "tour" && (
            <>
              <div className="tour" role="img" aria-label="صور استاد القاهرة" />
              <p>
                حدد القطاع، ثم مجموعة المقاعد والكرسي. اسحب لتغيير اتجاه الرؤية
                واستخدم زر الإضاءة لتجربة الليل والنهار.
              </p>
              {action("drone", "جولة جوية", Compass)}
              {action("pitch", "أرض الملعب", Landmark)}
              {action("map", "خريطة المقاعد")}
            </>
          )}
          {page === "exp" && (
            <>
              <div className="suite" />
              <p>
                عاين المدرجات بإضاءة محسّنة في LIVE. قارن الرؤية من المقاعد
                المجاورة وقرّب الصورة من مكانك.
              </p>
              {action("drone", "جولة جوية", Compass)}
              {action("pitch", "من أرض الملعب", Landmark)}
              {action("live", "اختيار كرسي في LIVE", Radio)}
            </>
          )}
          {page === "info" && (
            <>
              <p>
                تجربة تفاعلية لاستاد القاهرة. شكل الاستاد والترقيم تقديريان. حفظ
                المقعد محلي ولا يصدر تذكرة. LIVE جولة ثلاثية الأبعاد.
              </p>
              <a className="credits" href="credits.html" target="_blank">
                مصادر صور استاد القاهرة
              </a>
              {action("tour", "دليل الجولة")}
            </>
          )}
          {page === "results" && (
            <>
              <p>{Object.values(filters).filter(Boolean).join(" · ")}</p>
              {events === null ? (
                "جارٍ البحث…"
              ) : events === false ? (
                <p>
                  قاعدة بيانات التذاكر غير متصلة حاليًا. تقدر تعاين المقاعد وتحفظ
                  اختيارك.
                </p>
              ) : events.length ? (
                events.map((e) => (
                  <p key={e._id}>
                    {e.name} — {e.date}
                  </p>
                ))
              ) : (
                <p>
                  لا توجد تذاكر منشورة في النسخة الحالية. يمكنك معاينة المقاعد
                  وحفظ اختيارك.
                </p>
              )}
              {action("seat", "رؤية مميزة", Armchair)}
              {action("book", "تعديل البحث", Search)}
            </>
          )}
          {page === "search" && (
            <>
              <input
                autoFocus
                aria-label="البحث"
                placeholder="ابحث عن خدمة أو مدرج"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {[...nav, ...area.map((a) => [MapPin, a, "", "area"])]
                .filter(([, a, e]) =>
                  (a + e).toLowerCase().includes(query.toLowerCase()),
                )
                .map(([I, a, e, k]) => (
                  <button
                    className="result"
                    key={a + e}
                    onClick={() => {
                      if (k === "area") {
                        update("area", a);
                        go("book");
                      } else go(k);
                    }}
                  >
                    <I />
                    {a || e}
                  </button>
                ))}
              {![...area, ...nav.map(([, a, e]) => a + e)].some((a) =>
                a.toLowerCase().includes(query.toLowerCase()),
              ) && "لا توجد نتائج"}
            </>
          )}
        </section>
      </dialog>
    </main>
  );
}

import Navbar from "./components/Navbar";
import ExploreCards from "./components/ExploreCards";
import Hero from "./components/Hero";
import Intro from "./components/Intro";
import SeatList from "./components/SeatList";
