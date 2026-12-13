import { render, screen } from '@testing-library/react';

import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import ScrollAreaDemo from '@/demos/scroll-area';
import { expectAccessible } from '../../test/a11y';

describe('ScrollArea', () => {
  it('renders its content inside a scrolling viewport', () => {
    render(<ScrollAreaDemo />);
    const list = screen.getByRole('region', { name: 'Today in Urban Tasks' });
    const item = screen.getByText('Book train tickets to Izmir');
    expect(list).toContainElement(item);
    const viewport = item.closest('[data-slot="scroll-area-viewport"]') as HTMLElement;
    expect(viewport).toBeInTheDocument();
    expect(viewport).toHaveStyle({ overflowY: 'scroll' });
    expect(screen.getAllByRole('listitem')).toHaveLength(18);
  });

  it('scrolls sideways when given a horizontal bar', () => {
    render(<ScrollAreaDemo />);
    const drop = screen.getByText('Floor plan.png');
    const viewport = drop.closest('[data-slot="scroll-area-viewport"]') as HTMLElement;
    expect(viewport).toHaveStyle({ overflowX: 'scroll' });
  });

  it('shows its bars all the time with type="always"', () => {
    const { container } = render(
      <ScrollArea type="always" className="h-40 w-64">
        <p>Seven days by default.</p>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>,
    );
    const bars = container.querySelectorAll('[data-slot="scroll-area-scrollbar"]');
    expect(bars).toHaveLength(2);
    expect([...bars].map((bar) => bar.getAttribute('data-orientation')).sort()).toEqual(['horizontal', 'vertical']);
    expect(screen.getByText('Seven days by default.')).toBeInTheDocument();
  });

  it('demo has no accessibility violations', async () => {
    const { container } = render(<ScrollAreaDemo />);
    await expectAccessible(container);
  });
  it('keeps content to its width unless it scrolls sideways', () => {
    const { rerender } = render(
      <ScrollArea className="h-20">
        <p>Tall</p>
      </ScrollArea>,
    );
    const viewport = screen.getByText('Tall').closest('[data-slot="scroll-area-viewport"]') as HTMLElement;
    expect(viewport).toHaveClass('[&>div]:block!');
    rerender(
      <ScrollArea orientation="horizontal" className="h-20">
        <p>Tall</p>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>,
    );
    expect(viewport).not.toHaveClass('[&>div]:block!');
    expect(viewport.closest('[data-slot="scroll-area"]')).toHaveAttribute('data-orientation', 'horizontal');
  });
});
