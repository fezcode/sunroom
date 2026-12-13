import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Command, CommandDialog, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import CommandDemo from '@/demos/command';
import { expectAccessible } from '../../test/a11y';

/** Render the demo, open the palette from its button and wait for the search field to take focus. */
async function openPalette() {
  render(<CommandDemo />);
  await userEvent.click(screen.getByRole('button', { name: /^Search the studio/ }));
  const dialog = await screen.findByRole('dialog', { name: 'Command palette' });
  const input = screen.getByRole('combobox', { name: 'Command palette' });
  await waitFor(() => expect(input).toHaveFocus());
  return { dialog, input };
}

describe('Command', () => {
  it('opens as a named dialog with a search field and grouped commands', async () => {
    const { dialog } = await openPalette();
    expect(dialog).toHaveAttribute('data-slot', 'command-dialog');
    expect(screen.getByRole('listbox', { name: 'Commands' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Go to' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Actions' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Settings' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('option', { name: 'Tasks' })).toHaveAttribute('aria-selected', 'true'));
  });

  it('filters the commands as you type', async () => {
    await openPalette();
    await userEvent.keyboard('drops');
    await waitFor(() => expect(screen.queryByRole('option', { name: 'Tasks' })).not.toBeInTheDocument());
    expect(screen.getByRole('option', { name: 'Drops' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /^New task/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Actions' })).not.toBeInTheDocument();
  });

  it('shows the empty state when nothing matches', async () => {
    await openPalette();
    await userEvent.keyboard('zzzz');
    expect(await screen.findByText('Nothing matches that.')).toBeInTheDocument();
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('runs the highlighted command with Enter and closes', async () => {
    await openPalette();
    await userEvent.keyboard('upload');
    const upload = screen.getByRole('option', { name: /^Upload a file/ });
    await waitFor(() => expect(upload).toHaveAttribute('aria-selected', 'true'));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('Last command: Upload a file');
  });

  it('moves the highlight with the arrow keys', async () => {
    await openPalette();
    await waitFor(() => expect(screen.getByRole('option', { name: 'Tasks' })).toHaveAttribute('aria-selected', 'true'));
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('option', { name: 'Drops' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: 'Tasks' })).toHaveAttribute('aria-selected', 'false');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(screen.getByRole('option', { name: /^New task/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('opens with Ctrl+K and closes with Escape', async () => {
    render(<CommandDemo />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.keyboard('{Control>}k{/Control}');
    await screen.findByRole('dialog', { name: 'Command palette' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('calls onSelect on its own, outside a dialog', async () => {
    const onSelect = vi.fn();
    render(
      <Command label="Drop actions">
        <CommandInput placeholder="Search actions" />
        <CommandList>
          <CommandEmpty>No actions found.</CommandEmpty>
          <CommandItem onSelect={onSelect}>Archive drop</CommandItem>
          <CommandItem>Delete drop</CommandItem>
        </CommandList>
      </Command>,
    );
    const input = screen.getByRole('combobox', { name: 'Drop actions' });
    await userEvent.click(input);
    await userEvent.keyboard('arch');
    await waitFor(() => expect(screen.queryByRole('option', { name: 'Delete drop' })).not.toBeInTheDocument());
    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Archive drop' })).toHaveAttribute('aria-selected', 'true'),
    );
    await userEvent.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('demo has no accessibility violations', async () => {
    const { container } = render(<CommandDemo />);
    await expectAccessible(container);
  });

  it('open palette has no accessibility violations', async () => {
    const { dialog } = await openPalette();
    await expectAccessible(dialog);
  });
  it('leaves filtering to you with shouldFilter off, in a dialog too', async () => {
    render(
      <CommandDialog open shouldFilter={false} title="Search tasks">
        <CommandInput placeholder="Search" />
        <CommandList>
          <CommandItem>Water the plants</CommandItem>
          <CommandItem>Call the plumber</CommandItem>
        </CommandList>
      </CommandDialog>,
    );
    const input = await screen.findByRole('combobox', { name: 'Search tasks' });
    await userEvent.type(input, 'zzz');
    expect(screen.getByRole('option', { name: 'Water the plants' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Call the plumber' })).toBeInTheDocument();
  });
});
