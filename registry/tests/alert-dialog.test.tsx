import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import AlertDialogDemo from '@/demos/alert-dialog';
import { expectAccessible } from '../../test/a11y';

async function openDemo() {
  render(<AlertDialogDemo />);
  const trigger = screen.getByRole('button', { name: 'Delete project' });
  await userEvent.click(trigger);
  const dialog = await screen.findByRole('alertdialog', { name: /Kitchen refit/ });
  return { trigger, dialog };
}

describe('AlertDialog', () => {
  it('opens as an alert dialog with a title and description, focus on Cancel', async () => {
    const { dialog } = await openDemo();
    expect(dialog).toHaveAccessibleDescription(/14 tasks/);
    expect(screen.getByRole('button', { name: 'Keep it' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  });

  it('stays open when the veil is clicked', async () => {
    await openDemo();
    const veil = document.querySelector('[data-slot="alert-dialog-overlay"]') as HTMLElement;
    await userEvent.click(veil);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('closes with Escape and returns focus to the trigger', async () => {
    const { trigger } = await openDemo();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  it('runs the action and closes', async () => {
    const onDelete = vi.fn();
    const onCancel = vi.fn();
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogTitle>Sign out?</AlertDialogTitle>
          <AlertDialogDescription>Unsynced changes stay on this device.</AlertDialogDescription>
          <AlertDialogCancel onClick={onCancel}>Stay</AlertDialogCancel>
          <AlertDialogAction variant="danger" onClick={onDelete}>
            Sign out
          </AlertDialogAction>
        </AlertDialogContent>
      </AlertDialog>,
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  });

  it('keeps focus inside while open', async () => {
    const { dialog } = await openDemo();
    for (let i = 0; i < 4; i++) {
      await userEvent.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });

  it('open alert dialog has no accessibility violations', async () => {
    const { dialog } = await openDemo();
    await expectAccessible(dialog);
  });
});
