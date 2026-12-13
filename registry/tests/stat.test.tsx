import { render, screen } from '@testing-library/react';

import { Stat, StatDelta, StatDescription, StatIcon, StatLabel, StatValue } from '@/components/ui/stat';
import StatDemo from '@/demos/stat';
import { expectAccessible } from '../../test/a11y';

describe('Stat', () => {
  it('renders its parts with data slots, white by default', () => {
    render(
      <Stat data-testid="stat">
        <StatLabel>Drops sent</StatLabel>
        <StatValue>1,284</StatValue>
        <StatDescription>from last month</StatDescription>
      </Stat>,
    );
    const stat = screen.getByTestId('stat');
    expect(stat).toHaveAttribute('data-slot', 'stat');
    expect(stat).toHaveAttribute('data-tone', 'panel');
    expect(stat).toHaveClass('bg-panel', 'rounded-card');
    expect(screen.getByText('Drops sent')).toHaveAttribute('data-slot', 'stat-label');
    expect(screen.getByText('1,284')).toHaveClass('font-display', 'tabular-nums');
    expect(screen.getByText('from last month')).toHaveAttribute('data-slot', 'stat-description');
  });

  it('takes an app tint', () => {
    render(<Stat data-testid="stat" tone="sage" />);
    expect(screen.getByTestId('stat')).toHaveClass('bg-sage-tint');
    expect(screen.getByTestId('stat')).toHaveAttribute('data-tone', 'sage');
  });

  it('announces a rise, in sage when it is good', () => {
    render(<StatDelta direction="up">12%</StatDelta>);
    const delta = screen.getByText(/12%/);
    expect(delta).toHaveTextContent('Increased by 12%');
    expect(screen.getByText('Increased by')).toHaveClass('sr-only');
    expect(delta).toHaveAttribute('data-trend', 'good');
    expect(delta).toHaveClass('text-sage-ink');
  });

  it('announces a fall, in danger by default', () => {
    render(<StatDelta direction="down">3%</StatDelta>);
    const delta = screen.getByText(/3%/);
    expect(delta).toHaveTextContent('Decreased by 3%');
    expect(delta).toHaveAttribute('data-trend', 'bad');
    expect(delta).toHaveClass('text-danger-ink');
  });

  it('lets a fall be good news', () => {
    render(
      <StatDelta direction="down" trend="good">
        5
      </StatDelta>,
    );
    const delta = screen.getByText(/5/);
    expect(delta).toHaveTextContent('Decreased by 5');
    expect(delta).toHaveClass('text-sage-ink');
  });

  it('demo announces every delta with its direction', () => {
    render(<StatDemo />);
    expect(screen.getAllByText('Increased by')).toHaveLength(3);
    expect(screen.getAllByText('Decreased by')).toHaveLength(1);
    expect(screen.getByText('Tasks done this week').closest('[data-slot="stat"]')).toHaveAttribute('data-tone', 'terra');
  });

  it('demo has no accessibility violations', async () => {
    const { container } = render(<StatDemo />);
    await expectAccessible(container);
  });
  it('shows a decorative icon chip', () => {
    render(
      <Stat>
        <StatIcon>
          <svg data-testid="glyph" />
        </StatIcon>
        <StatLabel>Open tasks</StatLabel>
        <StatValue>12</StatValue>
      </Stat>,
    );
    const chip = screen.getByTestId('glyph').parentElement as HTMLElement;
    expect(chip).toHaveAttribute('data-slot', 'stat-icon');
    expect(chip).toHaveAttribute('aria-hidden', 'true');
  });
});
