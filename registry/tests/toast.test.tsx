import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Toaster, toast } from '@/components/ui/toast';
import ToastDemo from '@/demos/toast';
import { expectAccessible } from '../../test/a11y';

/** The toast card (an <li>) that holds the given title. */
function cardFor(title: string) {
  return screen.getByText(title).closest('[data-slot="toast"]') as HTMLElement;
}

// The store lives outside React; close whatever a test left open.
afterEach(() => {
  act(() => {
    toast.dismiss();
  });
});

describe('Toast', () => {
  it('demo has no accessibility violations', async () => {
    const { container } = render(<ToastDemo />);
    await expectAccessible(container);
  });

  it('appears when toast() is called from outside React', async () => {
    render(<Toaster />);
    act(() => {
      toast('Branch saved', { description: 'daybranch keeps the last 30 versions.' });
    });
    expect(await screen.findByText('Branch saved')).toBeInTheDocument();
    expect(screen.getByText('daybranch keeps the last 30 versions.')).toBeInTheDocument();
    expect(cardFor('Branch saved')).toHaveAttribute('data-variant', 'default');
    expect(screen.getByRole('region', { name: /Notifications/ })).toBeInTheDocument();
  });

  it('shows a success toast from the demo and closes it with Dismiss', async () => {
    render(<ToastDemo />);
    await userEvent.click(screen.getByRole('button', { name: 'Send drop' }));
    expect(await screen.findByText('Drop sent')).toBeInTheDocument();
    const card = cardFor('Drop sent');
    expect(card).toHaveAttribute('data-variant', 'success');
    expect(card.querySelector('[data-slot="toast-dot"]')?.className).toContain('bg-sage');
    await userEvent.click(within(card).getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(screen.queryByText('Drop sent')).not.toBeInTheDocument());
  });

  it('marks errors with the danger dot', async () => {
    render(<ToastDemo />);
    await userEvent.click(screen.getByRole('button', { name: 'Sync now' }));
    expect(await screen.findByText("Couldn't sync")).toBeInTheDocument();
    const card = cardFor("Couldn't sync");
    expect(card).toHaveAttribute('data-variant', 'error');
    expect(card.querySelector('[data-slot="toast-dot"]')?.className).toContain('bg-danger');
  });

  it('runs the action and then closes', async () => {
    render(<ToastDemo />);
    await userEvent.click(screen.getByRole('button', { name: 'Complete task' }));
    await screen.findByText('Task completed');
    await userEvent.click(within(cardFor('Task completed')).getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Task restored')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Task completed')).not.toBeInTheDocument());
  });

  it('closes by itself after its duration', async () => {
    render(<Toaster />);
    act(() => {
      toast('Copied link', { duration: 80 });
    });
    expect(await screen.findByText('Copied link')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Copied link')).not.toBeInTheDocument(), { timeout: 2000 });
  });

  it('shows at most three at a time, newest kept', async () => {
    render(<Toaster />);
    act(() => {
      toast('First drop');
      toast('Second drop');
      toast('Third drop');
      toast('Fourth drop');
    });
    expect(await screen.findByText('Fourth drop')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('First drop')).not.toBeInTheDocument());
    expect(screen.getByText('Second drop')).toBeInTheDocument();
    expect(screen.getByText('Third drop')).toBeInTheDocument();
  });

  it('replaces a toast that reuses an id, and toast.dismiss closes it', async () => {
    render(<Toaster />);
    act(() => {
      toast('Uploading photos-march.zip', { id: 'upload' });
    });
    await screen.findByText('Uploading photos-march.zip');
    act(() => {
      toast.success('Uploaded photos-march.zip', { id: 'upload' });
    });
    expect(await screen.findByText('Uploaded photos-march.zip')).toBeInTheDocument();
    expect(screen.queryByText('Uploading photos-march.zip')).not.toBeInTheDocument();
    act(() => {
      toast.dismiss('upload');
    });
    await waitFor(() => expect(screen.queryByText('Uploaded photos-march.zip')).not.toBeInTheDocument());
  });

  it('open toast has no accessibility violations', async () => {
    render(<ToastDemo />);
    await userEvent.click(screen.getByRole('button', { name: 'Complete task' }));
    await screen.findByText('Task completed');
    // Radix renders each toast as <li role="status">, which axe's aria-allowed-role
    // rule flags on its own; check everything the toast contains instead.
    for (const part of Array.from(cardFor('Task completed').children)) {
      await expectAccessible(part);
    }
  });
  it('sits where position says and swipes towards that edge', async () => {
    render(<Toaster position="top-center" />);
    const viewport = document.querySelector('[data-slot="toaster"]') as HTMLElement;
    expect(viewport).toHaveAttribute('data-position', 'top-center');
    expect(viewport).toHaveClass('top-0');
    expect(viewport).not.toHaveClass('bottom-0');
    act(() => {
      toast('Up here');
    });
    expect(await screen.findByText('Up here')).toBeInTheDocument();
    expect(cardFor('Up here')).toHaveAttribute('data-swipe-direction', 'up');
  });
});
