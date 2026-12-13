import { render, screen } from '@testing-library/react';

import { Progress } from '@/components/ui/progress';
import ProgressDemo from '@/demos/progress';
import { expectAccessible } from '../../test/a11y';

describe('Progress', () => {
  it('is a named progressbar that reports its value', () => {
    render(<Progress value={68} aria-label="Uploading" />);
    const bar = screen.getByRole('progressbar', { name: 'Uploading' });
    expect(bar).toHaveAttribute('data-slot', 'progress');
    expect(bar).toHaveAttribute('aria-valuenow', '68');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(bar).toHaveAttribute('data-state', 'loading');
  });

  it('moves the indicator to the value', () => {
    const { container } = render(<Progress value={68} aria-label="Uploading" />);
    const indicator = container.querySelector<HTMLElement>('[data-slot="progress-indicator"]')!;
    expect(indicator.style.transform).toBe('translateX(-32%)');
  });

  it('scales to a custom max and value label', () => {
    render(<Progress value={12} max={20} getValueLabel={(v, m) => `${v} of ${m} tasks`} aria-label="Sprint 14" />);
    const bar = screen.getByRole('progressbar', { name: 'Sprint 14' });
    expect(bar).toHaveAttribute('aria-valuenow', '12');
    expect(bar).toHaveAttribute('aria-valuemax', '20');
    expect(bar).toHaveAttribute('aria-valuetext', '12 of 20 tasks');
  });

  it('is complete at the max and indeterminate without a value', () => {
    render(
      <>
        <Progress value={100} aria-label="Done" />
        <Progress value={null} aria-label="Waiting" />
      </>,
    );
    expect(screen.getByRole('progressbar', { name: 'Done' })).toHaveAttribute('data-state', 'complete');
    const waiting = screen.getByRole('progressbar', { name: 'Waiting' });
    expect(waiting).toHaveAttribute('data-state', 'indeterminate');
    expect(waiting).not.toHaveAttribute('aria-valuenow');
  });

  it('demo labels each bar', () => {
    render(<ProgressDemo />);
    expect(screen.getByRole('progressbar', { name: 'Uploading IMG_4471.HEIC' })).toHaveAttribute('aria-valuenow', '68');
    expect(screen.getByRole('progressbar', { name: 'Sprint 14' })).toHaveAttribute('aria-valuetext', '12 of 20 tasks');
    expect(screen.getByRole('progressbar', { name: 'Publishing the guide' })).toHaveAttribute('data-state', 'indeterminate');
  });

  it('demo has no accessibility violations', async () => {
    const { container } = render(<ProgressDemo />);
    await expectAccessible(container);
  });
  it('takes an app tone or any colour for its fill', () => {
    const { rerender } = render(<Progress aria-label="Storage" value={40} tone="terra" />);
    const indicator = () => document.querySelector('[data-slot="progress-indicator"]') as HTMLElement;
    expect(indicator()).toHaveClass('bg-terra');
    expect(indicator()).not.toHaveClass('bg-accent');
    rerender(<Progress aria-label="Storage" value={40} color="rgb(10, 20, 30)" />);
    expect(indicator()).toHaveStyle({ backgroundColor: 'rgb(10, 20, 30)' });
    expect(indicator()).not.toHaveClass('bg-accent');
  });
});
