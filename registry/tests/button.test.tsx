import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Button } from '@/components/ui/button';
import ButtonDemo from '@/demos/button';
import { expectAccessible } from '../../test/a11y';

describe('Button', () => {
  it('is a real button that defaults to type="button"', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Create task</Button>);
    const button = screen.getByRole('button', { name: 'Create task' });
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('is reachable and pressable from the keyboard', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await userEvent.tab();
    expect(screen.getByRole('button')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('applies variant classes and lets className override', () => {
    render(
      <Button variant="quiet" className="bg-terra">
        Quiet
      </Button>,
    );
    const button = screen.getByRole('button');
    expect(button.className).toContain('bg-terra');
    expect(button.className).not.toContain('bg-wash ');
  });

  it('renders its child with asChild', () => {
    render(
      <Button asChild>
        <a href="/docs">Docs</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('data-slot', 'button');
    expect(link).not.toHaveAttribute('type');
  });

  it('does not fire when disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Saving
      </Button>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('demo has no accessibility violations', async () => {
    const { container } = render(<ButtonDemo />);
    await expectAccessible(container);
  });
  it('has a ghost variant with no surface until hovered', () => {
    render(<Button variant="ghost">More</Button>);
    const button = screen.getByRole('button', { name: 'More' });
    expect(button).toHaveClass('bg-transparent');
    expect(button).toHaveClass('hover:bg-wash');
  });
});
