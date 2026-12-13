import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import ContextMenuDemo from '@/demos/context-menu';
import { expectAccessible } from '../../test/a11y';

/** Render the demo and right-click the file card. */
async function openDemoMenu() {
  render(<ContextMenuDemo />);
  // Grab the card first: a modal menu hides the rest of the page from assistive tech.
  const card = screen.getByRole('button', { name: /trip-photos\.zip/ });
  fireEvent.contextMenu(card, { clientX: 40, clientY: 40 });
  const menu = await screen.findByRole('menu', { name: 'File actions' });
  return { card, menu };
}

describe('ContextMenu', () => {
  it('opens on a right-click', async () => {
    const { card, menu } = await openDemoMenu();
    expect(menu).toHaveAttribute('data-slot', 'context-menu-content');
    expect(card).toHaveAttribute('data-state', 'open');
    expect(screen.getByRole('menuitem', { name: /^Download/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Delete file' })).toHaveAttribute('data-variant', 'danger');
  });

  it('describes how to open it', () => {
    render(<ContextMenuDemo />);
    expect(screen.getByRole('button', { name: /trip-photos\.zip/ })).toHaveAccessibleDescription(
      /Right-click the file/,
    );
  });

  it('moves through items with the arrow keys', async () => {
    await openDemoMenu();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: /^Download/ })).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: /^Copy link/ })).toHaveFocus();
  });

  it('closes with Escape', async () => {
    const { card } = await openDemoMenu();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(card).toHaveAttribute('data-state', 'closed');
  });

  it('toggles a checkbox item and picks a radio item', async () => {
    const { card } = await openDemoMenu();
    expect(screen.getByRole('menuitemcheckbox', { name: 'Keep on this device' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('menuitemradio', { name: 'After a week' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Keep on this device' }));
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

    fireEvent.contextMenu(card, { clientX: 40, clientY: 40 });
    await screen.findByRole('menu', { name: 'File actions' });
    expect(screen.getByRole('menuitemcheckbox', { name: 'Keep on this device' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Never' }));
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

    fireEvent.contextMenu(card, { clientX: 40, clientY: 40 });
    await screen.findByRole('menu', { name: 'File actions' });
    expect(screen.getByRole('menuitemradio', { name: 'Never' })).toHaveAttribute('aria-checked', 'true');
  });

  it('runs an item with Enter and closes', async () => {
    const onSelect = vi.fn();
    render(
      <ContextMenu>
        <ContextMenuTrigger>Drop here</ContextMenuTrigger>
        <ContextMenuContent aria-label="Drop area actions">
          <ContextMenuItem onSelect={onSelect}>Paste file</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>,
    );
    fireEvent.contextMenu(screen.getByText('Drop here'));
    await screen.findByRole('menu', { name: 'Drop area actions' });
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Paste file' })).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });

  it('demo has no accessibility violations', async () => {
    const { container } = render(<ContextMenuDemo />);
    await expectAccessible(container);
  });

  it('open menu has no accessibility violations', async () => {
    const { menu } = await openDemoMenu();
    await expectAccessible(menu);
  });
  it('can leave long presses to the surface under it', () => {
    const onPointerDown = vi.fn((event: React.PointerEvent) => event.defaultPrevented);
    render(
      <ContextMenu>
        <ContextMenuTrigger longPress={false} onPointerDown={onPointerDown}>
          Board
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem>Add note</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>,
    );
    const board = screen.getByText('Board');
    // A finger press is marked handled, so Radix starts no long-press timer.
    expect(fireEvent.pointerDown(board, { pointerType: 'touch' })).toBe(false);
    // The mouse is left alone.
    expect(fireEvent.pointerDown(board, { pointerType: 'mouse' })).toBe(true);
    expect(onPointerDown).toHaveBeenCalledTimes(2);
  });
});
