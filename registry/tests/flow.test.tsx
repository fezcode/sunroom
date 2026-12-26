import { render, screen } from '@testing-library/react';

import { Flow } from '@/components/ui/flow';
import FlowDemo from '@/demos/flow';
import { expectAccessible } from '../../test/a11y';

describe('Flow', () => {
  it('renders its children over a CSS fallback when WebGL is unavailable', () => {
    render(
      <Flow palette="sage">
        <h3>Put a file in.</h3>
      </Flow>,
    );
    const host = screen.getByRole('heading').parentElement!;
    expect(host).toHaveAttribute('data-slot', 'flow');
    expect(host).toHaveAttribute('data-palette', 'sage');
    expect(host).not.toHaveAttribute('data-live'); // jsdom has no WebGL
    expect(host.style.background).toContain('radial-gradient');
  });

  it('takes four colours of its own, and new ones later', () => {
    const { container, rerender } = render(<Flow colors={['#102030', '#ffffff', '#aabbcc', '#ddeeff']} />);
    const host = container.querySelector<HTMLElement>('[data-slot=flow]')!;
    expect(host).toHaveAttribute('data-palette', 'custom');
    expect(host.style.background).toContain('rgb(16, 32, 48)');
    rerender(<Flow colors={['#405060', '#ffffff', '#aabbcc', '#ddeeff']} />);
    expect(host.style.background).toContain('rgb(64, 80, 96)');
  });

  it('hides the canvas from assistive technology', () => {
    const { container } = render(<Flow />);
    expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
  });

  it('demo has no accessibility violations', async () => {
    const { container } = render(<FlowDemo />);
    await expectAccessible(container);
  });
});
