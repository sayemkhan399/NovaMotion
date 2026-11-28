"use client";

import * as React from "react";

type Fare = {
  label: string;
  isLowest: boolean;
};

export type PriceCalendarRange = {
  start: Date | null;
  end: Date | null;
};

export interface PriceCalendarProps {
  onRangeChange?: (range: PriceCalendarRange) => void;
  className?: string;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const subscribeToCalendarTime = () => () => {};
const getCurrentMonth = () => {
  const today = new Date();
  return today.getFullYear() * 12 + today.getMonth();
};
const getServerMonth = () => 2026 * 12 + 10;
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const FARES_2026: Record<number, Fare> = {
  ...Object.fromEntries(
    [
      ["9.8k", "9.6k", "9k", "9k", "9.4k", "10.1k", "10.3k", "9.8k", "9k", "9k", "9.4k", "9.6k", "10.6k", "10.3k", "9.8k", "9.4k", "9k", "9k", "9.6k", "10.1k", "10.3k", "9.8k", "9.4k", "9k", "9k", "9.6k", "9.6k", "9.8k", "9.6k", "9.4k"],
      ["9.6k", "9k", "9k", "9k", "9.6k", "9.6k", "9k", "9k", "9k", "9k", "9k", "9.4k", "10.1k", "9.6k", "9.6k", "9.4k", "10.1k", "10.3k", "11.7k", "10.3k", "9.8k", "10.6k", "9.8k", "9.8k", "10.6k", "9.8k", "9.8k", "10.1k", "9.4k", "10.3k", "10.3k"],
    ].flatMap((monthValues, monthOffset) =>
      monthValues.map((label, index) => {
        const month = monthOffset + 10;
        const day = index + 1;
        const date = new Date(2026, month, day);
        const actualMonth = date.getMonth();
        return [
          dateKey(2026, actualMonth, date.getDate()),
          { label, isLowest: label === "9k" },
        ];
      }),
    ),
  ),
} as Record<number, Fare>;

function dateKey(year: number, month: number, day: number) {
  return year * 10_000 + (month + 1) * 100 + day;
}

function getFare(year: number, month: number, day: number) {
  return year === 2026 ? FARES_2026[dateKey(year, month, day)] : undefined;
}

function isSameDate(left: Date | null, right: Date) {
  return (
    left !== null &&
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

export function PriceCalendar({
  onRangeChange,
  className = "",
}: PriceCalendarProps) {
  const currentMonth = React.useSyncExternalStore(
    subscribeToCalendarTime,
    getCurrentMonth,
    getServerMonth,
  );
  const [monthOffset, setMonthOffset] = React.useState(0);
  const displayedMonth = currentMonth + monthOffset;
  const year = Math.floor(displayedMonth / 12);
  const monthIndex = ((displayedMonth % 12) + 12) % 12;
  const monthName = MONTHS[monthIndex]!;
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const [startDate, setStartDate] = React.useState<Date | null>(null);
  const [endDate, setEndDate] = React.useState<Date | null>(null);

  const chooseDate = (date: Date) => {
    if (startDate !== null && endDate === null) {
      if (date.getTime() < startDate.getTime()) {
        setStartDate(date);
        setEndDate(startDate);
        onRangeChange?.({ start: date, end: startDate });
      } else if (isSameDate(startDate, date)) {
        setEndDate(null);
      } else {
        setEndDate(date);
        onRangeChange?.({ start: startDate, end: date });
      }
      return;
    }

    setStartDate(date);
    setEndDate(null);
    onRangeChange?.({ start: date, end: null });
  };

  return (
    <section
      aria-label={`Flight price calendar for ${monthName} ${year}`}
      className={`w-full max-w-[430px] rounded-[24px] border border-black/[0.06] bg-white p-5 text-[#18181B] shadow-[0_14px_40px_rgba(24,24,27,0.08)] sm:p-6 ${className}`}
    >
      <header className="relative mb-5 flex items-center justify-center">
        <button
          type="button"
          onClick={() => setMonthOffset((offset) => offset - 1)}
          aria-label="Previous month"
          className="grid size-9 place-items-center rounded-full text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#18181B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-[18px]" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] sm:text-[19px]">
          {monthName} {year}
        </h2>
        <button
          type="button"
          onClick={() => setMonthOffset((offset) => offset + 1)}
          aria-label="Next month"
          className="grid size-9 place-items-center rounded-full text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#18181B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-[18px]" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </header>

      <div className="mb-2 grid grid-cols-7 text-center">
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="py-2 text-[11px] font-semibold uppercase tracking-wide text-[#71717A]"
          >
            {day}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: firstDay }, (_, index) => (
          <span
            key={`blank-${index}`}
            aria-hidden="true"
            className="h-[54px] sm:h-[58px]"
          />
        ))}
        {Array.from({ length: daysInMonth }, (_, index) => index + 1).map(
          (day) => {
            const date = new Date(year, monthIndex, day);
            const fare = getFare(year, monthIndex, day);
            const isStart = isSameDate(startDate, date);
            const isEnd = isSameDate(endDate, date);
            const inRange =
              startDate !== null &&
              endDate !== null &&
              date.getTime() > startDate.getTime() &&
              date.getTime() < endDate.getTime();
            const selected = isStart || isEnd;
            const startBeforeEnd =
              startDate !== null &&
              endDate !== null &&
              startDate.getTime() < endDate.getTime();
            const rangeStart = isStart && startBeforeEnd;
            const rangeEnd = isEnd && startBeforeEnd;
            const label = `${monthName} ${day}, ${year}`;

            return (
              <button
                key={day}
                type="button"
                onClick={() => chooseDate(date)}
                aria-label={`${label}${fare ? `, fare ${fare.label}` : ""}${fare?.isLowest ? ", lowest fare" : ""}`}
                aria-pressed={selected || inRange}
                className={`relative flex h-[54px] flex-col items-center justify-center rounded-xl transition-colors focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] sm:h-[58px] ${
                  selected
                    ? "z-[1] rounded-xl bg-[#7C3AED] text-white shadow-[0_4px_12px_rgba(124,58,237,0.22)]"
                    : inRange
                      ? "rounded-none bg-[#F1EBFF] text-[#18181B]"
                      : "text-[#18181B] hover:bg-[#F4F4F5]"
                } ${rangeStart ? "rounded-r-none" : ""} ${rangeEnd ? "rounded-l-none" : ""}`}
              >
                <span className="text-[14px] font-semibold leading-tight">
                  {day}
                </span>
                {fare && (
                  <span
                    className={`mt-1 text-[10px] font-semibold leading-none sm:text-[11px] ${
                      selected
                        ? "text-white/85"
                        : fare.isLowest
                          ? "text-[#15803D]"
                          : inRange
                            ? "text-[#6D28D9]"
                            : "text-[#71717A]"
                    }`}
                  >
                    {fare.label}
                  </span>
                )}
              </button>
            );
          },
        )}
      </div>

      <footer className="mt-5 flex items-center justify-between border-t border-[#E4E4E7] pt-4 text-[11px] text-[#71717A]">
        <span
          aria-hidden="true"
          className="mr-2 inline-block size-2 rounded-full bg-[#15803D]"
        />
        <span className="mr-auto">Lowest fare</span>
        <span>Select your travel dates</span>
      </footer>
    </section>
  );
}
