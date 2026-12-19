// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-chrono",
  title: "C++ dates and time: std::chrono",
  mystery: "Two servers in different timezones log 'the same' timestamp — one says 14:00, the other 18:00 — yet both events happened at the same instant. And a '30-day' duration computed with calendar math is wrong by an hour twice a year. Time is harder than it looks.",
  minutes: 30,
  lang: "cpp",
  requires: ["cpp-basics"],

  shortAnswer:
    "std::chrono separates time_points (instants) from durations (spans). system_clock gives wall time (timezone-dependent); steady_clock gives monotonic time for measuring intervals. time_zone (C++20) handles DST and named zones. Never do calendar math on timestamps — use chrono types which handle leap years, DST, and month lengths correctly.",

  ideas: [
    { id: "clock-types", text: "system_clock = wall time (can jump); steady_clock = monotonic (for intervals); utc_clock/tai_clock (C++20) for precise time" },
    { id: "duration-timepoint", text: "duration = span of time; time_point = specific instant = time_since_epoch + duration" },
    { id: "timezone", text: "std::chrono::time_zone (C++20) maps local↔UTC handling DST; current_zone() gets local zone" },
    { id: "no-calendar-math", text: "Never add days/months to timestamps manually — use chrono calendar types or time_zone which handle DST/leap correctly" },
  ],

  misconceptions: [
    {
      id: "timestamp-everywhere",
      belief: "Store local times everywhere — they're unambiguous",
      correction: "Local times are ambiguous during DST fall-back and meaningless across zones. Store UTC instants; convert to local only for display.",
    },
    {
      id: "system-for-measure",
      belief: "Use system_clock to measure how long something took",
      correction: "system_clock can jump (NTP sync, DST). Use steady_clock for intervals — it's monotonic.",
    },
    {
      id: "month-30-days",
      belief: "A month is 30 days, a year is 365",
      correction: "Months vary 28-31 days, years have leap days. Calendar math on durations is wrong — use chrono's calendar/time_zone facilities.",
    },
  ],

  sections: [
    {
      id: "clocks",
      title: "Clocks: system vs steady vs utc",
      simpler: "system_clock is the wall clock — it can jump when NTP corrects or DST hits. steady_clock is a stopwatch — it only moves forward, perfect for 'how long did this take'. utc_clock (C++20) is precise UTC without leap seconds.",
      blocks: [
        text("clk-1", `**Clock types**:\n\n- \`std::chrono::system_clock\` — wall time, timezone-aware via time_zone; CAN jump (NTP, DST)\n- \`std::chrono::steady_clock\` — monotonic, never jumps; use for measuring intervals\n- \`std::chrono::utc_clock\` / \`tai_clock\` (C++20) — precise, no leap-second ambiguity\n\nFor 'how long did X take': steady_clock. For 'what time is it': system_clock + time_zone.`),
        { id: "clk-code", type: "code", lang: "cpp", runnable: false, source: `auto start = std::chrono::steady_clock::now();
do_work();
auto elapsed = std::chrono::steady_clock::now() - start;
std::cout << std::chrono::duration<double>(elapsed).count();

auto now = std::chrono::system_clock::now();  // wall time` },
        question("q-clk", "clock-types", "Measuring elapsed time — use...", {
          steady: "steady_clock — monotonic, can't jump",
          system: "system_clock",
          utc: "utc_clock",
        }, "steady", "system_clock can jump backward (NTP/DST) giving negative durations. steady_clock only moves forward.", { difficulty: 1 }),
        realCase("clk-case", "The timer that went negative", "A timeout system used system_clock for elapsed time. An NTP sync jumped the clock backward — elapsed went negative, timeout never fired.", "system_clock isn't monotonic — wall-clock adjustments break interval measurement.", "Wall time used for duration measurement.", "Switched to steady_clock — monotonic, immune to wall-clock adjustments."),
      ],
    },
    {
      id: "durations",
      title: "Durations and time_points",
      simpler: "A duration is '5 seconds' or '3 days' — a span. A time_point is 'March 5th at 14:30' — a specific instant. You add durations to time_points to get new time_points.",
      blocks: [
        text("dur-1", `**duration** = span of time (\`std::chrono::seconds\`, \`minutes\`, \`hours\`, \`milliseconds\`...). **time_point** = specific instant relative to a clock's epoch.\n\n\`time_point + duration = time_point\`; \`time_point - time_point = duration\`. Clock epoch differs per clock — system_clock epoch is implementation-defined (usually Unix epoch).`),
        { id: "dur-code", type: "code", lang: "cpp", runnable: false, source: `using namespace std::chrono;
auto tp = system_clock::now();
auto later = tp + hours{2} + minutes{30};   // time_point + durations
auto span = later - tp;                     // duration

// duration_cast for unit conversion:
auto secs = duration_cast<seconds>(span);` },
        question("q-dur", "duration-timepoint", "time_point - time_point gives...", {
          duration: "A duration — the span between them",
          tp: "A time_point",
          error: "Error",
        }, "duration", "Subtracting two instants yields the duration between them.", { difficulty: 1 }),
      ],
    },
    {
      id: "timezone",
      title: "Time zones and DST (C++20)",
      simpler: "C++20 added std::chrono::time_zone — named zones like 'America/New_York' that know their DST rules. Convert between local and UTC correctly without hand-rolled offset math.",
      blocks: [
        text("tz-1", `**std::chrono::time_zone** (C++20) handles timezones:\n\n- \`locate_zone("America/New_York")\` — get a zone\n- \`current_zone()\` — system's local zone\n- \`zoned_time\` / \`time_zone::to_local\` / \`to_sys\` — convert between local civil time and UTC instants\n- Handles DST transitions, historical changes\n\nStore UTC instants; convert to local only for display. Local times are ambiguous during DST fall-back.`),
        { id: "tz-code", type: "code", lang: "cpp", runnable: false, source: `#include <chrono>
using namespace std::chrono;

auto ny = locate_zone("America/New_York");
auto tp = sys_days{year{2024}/3/10} + 2h;   // 2am — DST gap!
zoned_time zt{*ny, local_time<milliseconds>{tp}};
// zt handles the nonexistent 2am correctly` },
        question("q-tz", "timezone", "During DST fall-back, a local time like 1:30am is...", {
          ambiguous: "Ambiguous — occurs twice; time_zone resolves via choose",
          unique: "Unique",
          error: "Error",
        }, "ambiguous", "Local times repeat during fall-back — must store UTC instants or specify disambiguation.", { difficulty: 3 }),
        realCase("tz-case", "The meeting that happened twice", "A scheduler stored '1:30am local' for a DST transition night — the meeting was booked at BOTH 1:30s (EDT and EST).", "Local time is ambiguous during fall-back — two instants map to same civil time.", "Storing local wall time instead of UTC instant.", "Store UTC time_point; convert to local for display only — unambiguous."),
      ],
    },
  ],

  whenToUse: {
    use: [
      "steady_clock for measuring intervals — monotonic",
      "system_clock + time_zone for wall-clock display",
      "Store UTC instants; convert to local only for display",
      "C++20 time_zone for DST-aware conversions",
      "duration_cast for unit conversions",
      "Calendar types (year/month/day) for date arithmetic",
    ],
    avoid: [
      "system_clock for elapsed time — can jump",
      "Manual month/day arithmetic — use chrono calendar types",
      "Storing local times — ambiguous during DST",
      "Assuming all months are 30 days",
      "Mixing time_points from different clocks",
    ],
  },

  explain: {
    prompt: "Explain std::chrono: clock types (system/steady/utc), durations vs time_points, C++20 time_zone for DST, and best practices for storing and measuring time.",
    modelAnswer: "system_clock = wall time (can jump via NTP/DST); steady_clock = monotonic for intervals; utc_clock/tai_clock (C++20) = precise UTC. duration = span; time_point = instant = epoch + duration. C++20 time_zone handles named zones and DST transitions — locate_zone, zoned_time, to_sys/to_local. Store UTC instants (unambiguous); convert to local only for display. Never do calendar math manually — chrono calendar types handle month lengths and leap years. Local times are ambiguous during DST fall-back.",
  },

  reviewQuestions: [
    reviewQuestion("r-clk", "clock-types", "Measure elapsed time with...", { steady: "steady_clock", system: "system_clock", utc: "utc_clock" }, "steady", "Monotonic — can't jump backward."),
    reviewQuestion("r-dur", "duration-timepoint", "time_point - time_point = ...", { duration: "Duration", tp: "Time_point", error: "Error" }, "duration", "Span between two instants."),
    reviewQuestion("r-tz", "timezone", "DST fall-back makes local time...", { ambiguous: "Ambiguous — occurs twice", unique: "Unique", error: "Error" }, "ambiguous", "Store UTC, display local."),
    reviewQuestion("r-store", "no-calendar-math", "Best practice for storage...", { utc: "Store UTC instants", local: "Store local", string: "Store strings" }, "utc", "Unambiguous across zones/DST."),
    reviewQuestion("r-month", "no-calendar-math", "Months have...", { varies: "28-31 days — use chrono calendar", always: "30 days", fixed: "Fixed length" }, "varies", "Calendar math is wrong — use chrono types."),
  ],

  summary: [
    "steady_clock for intervals; system_clock for wall time",
    "duration = span; time_point = instant",
    "C++20 time_zone handles DST and named zones",
    "Store UTC instants — local times ambiguous in DST",
    "Never manual calendar math — chrono handles it",
    "system_clock can jump — not for measuring",
  ],

  sources: [
    { label: "cppreference: chrono", url: "https://en.cppreference.com/w/cpp/chrono" },
    { label: "cppreference: time_zone", url: "https://en.cppreference.com/w/cpp/chrono/time_zone" },
    { label: "C++20 chrono", url: "https://en.cppreference.com/w/cpp/chrono" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
