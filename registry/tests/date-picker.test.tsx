import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { format } from 'date-fns';

import { DatePicker, DateRangePicker } from '@/components/ui/date-picker';
import DatePickerDemo from '@/demos/date-picker';
import { expectAccessible } from '../../test/a11y';

const TODAY = new Date(2026, 11, 8);

async function closed() {
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}

describe('DatePicker', () => {
  it('names the trigger by its label and shows the formatted date', () => {
    render(<DatePickerDemo />);
    const due = screen.getByRole('button', { name: 'Due date 12 Dec 2026' });
    expect(due).toHaveAttribute('data-slot', 'date-picker-trigger');
    expect(due).toHaveAttribute('aria-haspopup', 'dialog');
    expect(due).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Sprint 14 Dec – 18 Dec 2026' })).toBeInTheDocument();
  });

  it('shows a soft placeholder while empty', () => {
    render(<DatePicker aria-label="Due date" />);
    const trigger = screen.getByRole('button', { name: 'Due date' });
    expect(trigger).toHaveTextContent('Pick a date');
    expect(trigger).toHaveAttribute('data-empty', 'true');
  });

  it('opens a calendar on the chosen month and closes after a pick', async () => {
    render(<DatePickerDemo />);
    await userEvent.click(screen.getByRole('button', { name: 'Due date 12 Dec 2026' }));
    const dialog = await screen.findByRole('dialog', { name: 'Choose a date' });
    expect(within(dialog).getByRole('grid', { name: 'December 2026' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /^12 December 2026, \w+(, today)?, selected/ })).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: /^15 December 2026/ }));
    await closed();
    const trigger = screen.getByRole('button', { name: 'Due date 15 Dec 2026' });
    expect(trigger).toHaveFocus();
  });

  it('closes with Escape without changing the date', async () => {
    render(<DatePickerDemo />);
    await userEvent.click(screen.getByRole('button', { name: 'Due date 12 Dec 2026' }));
    await screen.findByRole('dialog', { name: 'Choose a date' });
    await userEvent.keyboard('{Escape}');
    await closed();
    expect(screen.getByRole('button', { name: 'Due date 12 Dec 2026' })).toHaveFocus();
  });

  it('is controlled when given a value', async () => {
    const onValueChange = vi.fn();
    render(
      <DatePicker aria-label="Starts" value={new Date(2026, 0, 5)} onValueChange={onValueChange} today={TODAY} />,
    );
    const trigger = screen.getByRole('button', { name: 'Starts' });
    expect(trigger).toHaveTextContent('5 Jan 2026');

    await userEvent.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: 'Choose a date' });
    await userEvent.click(within(dialog).getByRole('button', { name: /^9 January 2026/ }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(format(onValueChange.mock.calls[0][0] as Date, 'yyyy-MM-dd')).toBe('2026-01-09');
    // The parent kept its value, so the trigger still shows it.
    expect(trigger).toHaveTextContent('5 Jan 2026');
  });

  it('formats with a custom date-fns pattern', () => {
    render(<DatePicker aria-label="Due" defaultValue={new Date(2026, 11, 12)} dateFormat="EEEE d MMMM" />);
    expect(screen.getByRole('button', { name: 'Due' })).toHaveTextContent('Saturday 12 December');
  });
});

describe('DateRangePicker', () => {
  it('picks the first and last day, then closes', async () => {
    const onValueChange = vi.fn();
    render(<DateRangePicker aria-label="Trip" today={TODAY} onValueChange={onValueChange} />);
    const trigger = screen.getByRole('button', { name: 'Trip' });
    expect(trigger).toHaveTextContent('Pick a date range');

    await userEvent.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: 'Choose dates' });
    expect(within(dialog).getByRole('grid', { name: 'December 2026' })).toBeInTheDocument();
    expect(within(dialog).getByRole('grid', { name: 'January 2027' })).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: /^10 December 2026/ }));
    expect(screen.getByRole('dialog', { name: 'Choose dates' })).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: /^18 December 2026/ }));
    await closed();

    expect(trigger).toHaveTextContent('10 Dec – 18 Dec 2026');
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it('applies a preset from the list beside the calendar', async () => {
    render(<DatePickerDemo />);
    await userEvent.click(screen.getByRole('button', { name: 'Sprint 14 Dec – 18 Dec 2026' }));
    const dialog = await screen.findByRole('dialog', { name: 'Choose dates' });
    const presets = within(dialog).getByRole('group', { name: 'Presets' });
    expect(within(presets).getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Today',
      'Next 7 days',
      'This month',
    ]);
    expect(within(presets).getByRole('button', { name: 'Next 7 days' })).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(within(presets).getByRole('button', { name: 'Next 7 days' }));
    await closed();
    expect(screen.getByRole('button', { name: 'Sprint 8 Dec – 14 Dec 2026' })).toBeInTheDocument();
    expect(screen.getByText('7 days for the spring launch tasks.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Sprint 8 Dec – 14 Dec 2026' }));
    const reopened = await screen.findByRole('dialog', { name: 'Choose dates' });
    expect(within(reopened).getByRole('button', { name: 'Next 7 days' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('demo has no accessibility violations', async () => {
    const { container } = render(<DatePickerDemo />);
    await expectAccessible(container);
  });

  it('open popovers have no accessibility violations', async () => {
    render(<DatePickerDemo />);
    await userEvent.click(screen.getByRole('button', { name: 'Due date 12 Dec 2026' }));
    await expectAccessible(await screen.findByRole('dialog', { name: 'Choose a date' }));
    await userEvent.keyboard('{Escape}');
    await closed();

    await userEvent.click(screen.getByRole('button', { name: 'Sprint 14 Dec – 18 Dec 2026' }));
    await expectAccessible(await screen.findByRole('dialog', { name: 'Choose dates' }));
  });
  it('shows a footer that can pick a date or clear it', async () => {
    const onValueChange = vi.fn();
    render(
      <DatePicker
        aria-label="Due date"
        today={TODAY}
        onValueChange={onValueChange}
        footer={({ select }) => (
          <>
            <button type="button" onClick={() => select(TODAY)}>
              Today
            </button>
            <button type="button" onClick={() => select(undefined)}>
              Clear
            </button>
          </>
        )}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Due date' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Today' }));
    await closed();
    expect(onValueChange).toHaveBeenLastCalledWith(TODAY);
    expect(screen.getByRole('button', { name: 'Due date' })).toHaveTextContent('8 Dec 2026');

    await userEvent.click(screen.getByRole('button', { name: 'Due date' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Clear' }));
    await closed();
    expect(onValueChange).toHaveBeenLastCalledWith(undefined);
    expect(screen.getByRole('button', { name: 'Due date' })).toHaveTextContent('Pick a date');
  });

  it('starts the week on the day asked for', async () => {
    render(<DatePicker aria-label="Due date" today={TODAY} weekStartsOn={1} />);
    await userEvent.click(screen.getByRole('button', { name: 'Due date' }));
    const dialog = await screen.findByRole('dialog');
    // The weekday row is hidden from screen readers (each day cell names its own day).
    expect(dialog.querySelector('thead th')).toHaveAttribute('aria-label', 'Monday');
  });
});
