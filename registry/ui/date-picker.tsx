import * as React from 'react';
import { addDays, endOfMonth, format, isSameDay, isSameYear, startOfDay, startOfMonth } from 'date-fns';
import type { DateRange, Matcher } from 'react-day-picker';
import { CalendarBlankIcon } from '@phosphor-icons/react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

/*
 * A field that looks like an input and opens a calendar in a popover. The
 * trigger shows the date ("12 Dec 2026") or a soft placeholder; picking a day
 * closes the popover and hands focus back. DateRangePicker shows two months,
 * closes once both ends are chosen, and can list presets beside the calendar.
 * Both work controlled (value + onValueChange) or uncontrolled (defaultValue).
 *
 * Give the trigger a name with aria-labelledby pointing at your label: the
 * picker appends its own value, so it reads "Due date 12 Dec 2026".
 */
const DEFAULT_FORMAT = 'd MMM yyyy';

const TRIGGER = [
  'h-11 w-full justify-start gap-3 rounded-control bg-panel px-4 text-left text-[15px] font-normal text-ink',
  'hover:translate-y-0 hover:bg-paper active:scale-100',
  'data-[state=open]:shadow-[inset_0_0_0_1.5px_var(--accent)] data-empty:text-soft',
  'aria-invalid:shadow-[inset_0_0_0_1.5px_var(--danger)]',
];

type TriggerProps = Omit<React.ComponentProps<'button'>, 'value' | 'defaultValue' | 'onChange' | 'children'>;

type PickerProps = TriggerProps & {
  /** Shown while nothing is chosen. */
  placeholder?: string;
  /** A date-fns format string for the trigger. */
  dateFormat?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The date treated as today (defaults to now). Handy for tests and demos. */
  today?: Date;
  /** Days that can't be chosen, as react-day-picker matchers. */
  disabledDays?: Matcher | Matcher[];
  startMonth?: Date;
  endMonth?: Date;
  captionLayout?: 'label' | 'dropdown' | 'dropdown-months' | 'dropdown-years';
  align?: 'start' | 'center' | 'end';
  /** The accessible name of the popover. */
  calendarLabel?: string;
  /** The first day of the week: 0 is Sunday, 1 is Monday. Defaults to the locale's. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
};

type DatePickerFooterApi = {
  /** Choose a date (or undefined to clear) and close the popover. */
  select: (date: Date | undefined) => void;
  close: () => void;
};

type DateRangePreset = {
  label: string;
  /** Builds the range from today's date. */
  range: (today: Date) => DateRange;
};

const DEFAULT_PRESETS: DateRangePreset[] = [
  { label: 'Today', range: (today) => ({ from: today, to: today }) },
  { label: 'Next 7 days', range: (today) => ({ from: today, to: addDays(today, 6) }) },
  { label: 'This month', range: (today) => ({ from: startOfMonth(today), to: startOfDay(endOfMonth(today)) }) },
];

function useControllableValue<T>(value: T | undefined, defaultValue: T | undefined, onChange?: (next: T | undefined) => void) {
  const [inner, setInner] = React.useState<T | undefined>(defaultValue);
  const current = value !== undefined ? value : inner;
  const setValue = React.useCallback(
    (next: T | undefined) => {
      setInner(next);
      onChange?.(next);
    },
    [onChange],
  );
  return [current, setValue] as const;
}

function useOpenState(open: boolean | undefined, defaultOpen: boolean | undefined, onOpenChange?: (open: boolean) => void) {
  const [inner, setInner] = React.useState(defaultOpen ?? false);
  const isOpen = open ?? inner;
  const setOpen = React.useCallback(
    (next: boolean) => {
      setInner(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  return [isOpen, setOpen] as const;
}

function formatRange(range: DateRange | undefined, dateFormat: string, placeholder: string) {
  const from = range?.from;
  if (!from) return placeholder;
  const to = range?.to;
  if (!to || isSameDay(from, to)) return format(from, dateFormat);
  if (dateFormat === DEFAULT_FORMAT && isSameYear(from, to)) {
    return `${format(from, 'd MMM')} – ${format(to, dateFormat)}`;
  }
  return `${format(from, dateFormat)} – ${format(to, dateFormat)}`;
}

function sameRange(a: DateRange | undefined, b: DateRange) {
  if (!a?.from || !a.to || !b.from || !b.to) return false;
  return isSameDay(a.from, b.from) && isSameDay(a.to, b.to);
}

function DatePickerTrigger({
  className,
  empty,
  label,
  'aria-labelledby': labelledBy,
  ...props
}: TriggerProps & { empty: boolean; label: string }) {
  const valueId = React.useId();
  return (
    <PopoverTrigger asChild>
      <Button
        variant="outline"
        data-slot="date-picker-trigger"
        data-empty={empty || undefined}
        aria-labelledby={labelledBy ? `${labelledBy} ${valueId}` : undefined}
        className={cn(TRIGGER, className)}
        {...props}
      >
        <CalendarBlankIcon aria-hidden weight="bold" className="size-[18px] text-soft" />
        <span id={valueId} className="truncate">
          {label}
        </span>
      </Button>
    </PopoverTrigger>
  );
}

function DatePicker({
  value,
  defaultValue,
  onValueChange,
  placeholder = 'Pick a date',
  dateFormat = DEFAULT_FORMAT,
  open,
  defaultOpen,
  onOpenChange,
  today,
  disabledDays,
  startMonth,
  endMonth,
  captionLayout,
  align = 'start',
  calendarLabel = 'Choose a date',
  weekStartsOn,
  footer,
  ...props
}: PickerProps & {
  value?: Date;
  defaultValue?: Date;
  onValueChange?: (date: Date | undefined) => void;
  /**
   * A row under the calendar, e.g. Today and Clear buttons. A function gets
   * `select` (choose a date, or undefined to clear, and close) and `close`.
   */
  footer?: React.ReactNode | ((api: DatePickerFooterApi) => React.ReactNode);
}) {
  const [date, setDate] = useControllableValue(value, defaultValue, onValueChange);
  const [isOpen, setOpen] = useOpenState(open, defaultOpen, onOpenChange);

  return (
    <Popover open={isOpen} onOpenChange={setOpen}>
      <DatePickerTrigger empty={!date} label={date ? format(date, dateFormat) : placeholder} {...props} />
      <PopoverContent data-slot="date-picker-content" aria-label={calendarLabel} align={align} className="w-auto p-3">
        <Calendar
          mode="single"
          autoFocus
          selected={date}
          onSelect={(next) => {
            setDate(next);
            if (next) setOpen(false);
          }}
          defaultMonth={date ?? today}
          today={today}
          disabled={disabledDays}
          startMonth={startMonth}
          endMonth={endMonth}
          captionLayout={captionLayout}
          weekStartsOn={weekStartsOn}
        />
        {footer ? (
          <div data-slot="date-picker-footer" className="mt-3 flex items-center gap-2 border-t border-line pt-3">
            {typeof footer === 'function'
              ? footer({
                  select: (next) => {
                    setDate(next);
                    setOpen(false);
                  },
                  close: () => setOpen(false),
                })
              : footer}
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function DateRangePicker({
  value,
  defaultValue,
  onValueChange,
  placeholder = 'Pick a date range',
  dateFormat = DEFAULT_FORMAT,
  open,
  defaultOpen,
  onOpenChange,
  today,
  disabledDays,
  startMonth,
  endMonth,
  captionLayout,
  align = 'start',
  calendarLabel = 'Choose dates',
  weekStartsOn,
  numberOfMonths = 2,
  presets = false,
  ...props
}: PickerProps & {
  value?: DateRange;
  defaultValue?: DateRange;
  onValueChange?: (range: DateRange | undefined) => void;
  /** Months shown side by side. */
  numberOfMonths?: number;
  /** true for Today, Next 7 days and This month, or your own list. */
  presets?: boolean | DateRangePreset[];
}) {
  const now = React.useMemo(() => startOfDay(today ?? new Date()), [today]);
  const [range, setRange] = useControllableValue(value, defaultValue, onValueChange);
  const [isOpen, setOpenState] = useOpenState(open, defaultOpen, onOpenChange);
  const [month, setMonth] = React.useState<Date>(() => range?.from ?? now);
  const presetList: DateRangePreset[] = presets === true ? DEFAULT_PRESETS : presets || [];

  function setOpen(next: boolean) {
    // Each time it opens, show the chosen range (or today) again.
    if (next) setMonth(range?.from ?? now);
    setOpenState(next);
  }

  return (
    <Popover open={isOpen} onOpenChange={setOpen}>
      <DatePickerTrigger empty={!range?.from} label={formatRange(range, dateFormat, placeholder)} {...props} />
      <PopoverContent
        data-slot="date-picker-content"
        aria-label={calendarLabel}
        align={align}
        className="flex w-auto flex-col gap-3 p-3 sm:flex-row"
      >
        {presetList.length > 0 && (
          <div
            role="group"
            aria-label="Presets"
            data-slot="date-range-presets"
            className="flex flex-wrap gap-1 border-b border-line pb-3 sm:w-36 sm:flex-col sm:flex-nowrap sm:border-r sm:border-b-0 sm:pr-3 sm:pb-0"
          >
            {presetList.map((preset) => {
              const next = preset.range(now);
              return (
                <Button
                  key={preset.label}
                  size="sm"
                  variant="quiet"
                  aria-pressed={sameRange(range, next)}
                  className="justify-start bg-transparent font-medium hover:translate-y-0 hover:bg-wash aria-pressed:bg-accent-tint aria-pressed:text-accent-ink"
                  onClick={() => {
                    setRange(next);
                    setMonth(next.from ?? now);
                    setOpen(false);
                  }}
                >
                  {preset.label}
                </Button>
              );
            })}
          </div>
        )}
        <Calendar
          mode="range"
          resetOnSelect
          autoFocus
          numberOfMonths={numberOfMonths}
          month={month}
          onMonthChange={setMonth}
          selected={range}
          onSelect={(next) => {
            setRange(next);
            if (next?.from && next.to) setOpen(false);
          }}
          today={now}
          disabled={disabledDays}
          startMonth={startMonth}
          endMonth={endMonth}
          captionLayout={captionLayout}
          weekStartsOn={weekStartsOn}
        />
      </PopoverContent>
    </Popover>
  );
}

export { DatePicker, DateRangePicker, type DatePickerFooterApi, type DateRangePreset };
