import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from '@/components/ui/input-group';
import InputGroupDemo from '@/demos/input-group';
import { expectAccessible } from '../../test/a11y';

describe('InputGroup', () => {
  it('wraps a labelled control in a group box', () => {
    render(<InputGroupDemo />);
    const search = screen.getByRole('searchbox', { name: 'Search tasks' });
    expect(search).toHaveAttribute('data-slot', 'input-group-control');
    const group = search.closest('[data-slot="input-group"]');
    expect(group).toHaveAttribute('role', 'group');
    expect(group?.className).toContain('rounded-control');
    // The control hands its line and outline to the group.
    expect(search.className).toContain('shadow-none');
    expect(search.className).not.toContain('rounded-control');
    expect(screen.getByRole('textbox', { name: 'Note on this branch' })).toHaveAttribute(
      'data-slot',
      'input-group-control',
    );
  });

  it('focuses the input when an addon is clicked', async () => {
    render(<InputGroupDemo />);
    await userEvent.click(screen.getByText('drops.fezcode.studio/d/'));
    expect(screen.getByRole('textbox', { name: 'Drop link' })).toHaveFocus();

    await userEvent.click(screen.getByText('days'));
    expect(screen.getByRole('spinbutton', { name: 'Expires after' })).toHaveFocus();
  });

  it('lets buttons in an addon keep their own clicks', async () => {
    render(<InputGroupDemo />);
    const copy = screen.getByRole('button', { name: 'Copy' });
    expect(copy).toHaveAttribute('data-slot', 'input-group-button');
    await userEvent.click(copy);
    expect(screen.getByRole('button', { name: 'Copied' })).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Drop link' })).not.toHaveFocus();
  });

  it('types into the input and clears it from an inline-end button', async () => {
    render(<InputGroupDemo />);
    const search = screen.getByRole('searchbox', { name: 'Search tasks' });
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
    await userEvent.type(search, 'plumber');
    expect(search).toHaveValue('plumber');

    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(search).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
  });

  it('counts characters in a block-end addon and submits', async () => {
    render(<InputGroupDemo />);
    const note = screen.getByRole('textbox', { name: 'Note on this branch' });
    const post = screen.getByRole('button', { name: 'Post note' });
    expect(post).toBeDisabled();
    expect(screen.getByText('0/280')).toBeInTheDocument();

    await userEvent.type(note, 'Moved the API keys');
    expect(screen.getByText('18/280')).toBeInTheDocument();
    expect(post).toBeEnabled();
    await userEvent.click(post);
    expect(note).toHaveValue('');
    expect(screen.getByText('Note posted to the branch.')).toBeInTheDocument();
  });

  it('marks addon alignment and button size, and merges className', () => {
    render(
      <InputGroup className="max-w-60">
        <InputGroupAddon align="inline-end" className="pr-3">
          <InputGroupText>kg</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Weight" />
        <InputGroupAddon align="block-start">
          <InputGroupButton size="icon-sm" aria-label="Reset weight">
            0
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>,
    );
    const input = screen.getByRole('textbox', { name: 'Weight' });
    const group = screen.getByRole('group');
    expect(group.className).toContain('max-w-60');
    const [end, top] = Array.from(group.querySelectorAll('[data-slot="input-group-addon"]'));
    expect(end).toHaveAttribute('data-align', 'inline-end');
    expect(end.className).toContain('pr-3');
    expect(end.className).not.toContain('pr-4');
    expect(top).toHaveAttribute('data-align', 'block-start');
    const reset = screen.getByRole('button', { name: 'Reset weight' });
    expect(reset).toHaveAttribute('data-size', 'icon-sm');
    expect(reset.className).toContain('size-9');
    expect(reset.className).not.toContain('h-11');
    expect(input).toHaveAttribute('data-slot', 'input-group-control');
  });

  it('demo has no accessibility violations', async () => {
    const { container } = render(<InputGroupDemo />);
    await expectAccessible(container);
  });
  it('lets a textarea keep its own height when an addon sits under it', () => {
    render(
      <InputGroup data-testid="box">
        <InputGroupTextarea aria-label="Comment" />
        <InputGroupAddon align="block-end">0 of 280</InputGroupAddon>
      </InputGroup>,
    );
    expect(screen.getByTestId('box').className).toContain('has-[>[data-align=block-end]]:[&>textarea]:flex-none');
  });
});
