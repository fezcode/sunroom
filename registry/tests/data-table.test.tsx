import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { DataTable, createDataTableColumnHelper } from '@/components/ui/data-table';
import DataTableDemo from '@/demos/data-table';
import { expectAccessible } from '../../test/a11y';

type Drop = { name: string; kind: string; size: number };

const drops: Drop[] = [
  { name: 'Invoice march.pdf', kind: 'Document', size: 240 },
  { name: 'Beach.jpg', kind: 'Image', size: 3200 },
  { name: 'Notes.txt', kind: 'Document', size: 4 },
  { name: 'Archive.zip', kind: 'Archive', size: 18000 },
  { name: 'Clip.mp4', kind: 'Video', size: 52000 },
];

const helper = createDataTableColumnHelper<Drop>();
const columns = helper.columns([
  helper.accessor('name', { header: 'Name' }),
  helper.accessor('kind', { header: 'Kind' }),
  helper.accessor('size', { header: 'Size', cell: (info) => `${info.getValue()} KB`, meta: { className: 'text-right' } }),
]);

const dropLabel = (drop: Drop) => `Select ${drop.name}`;

function renderDrops(pageSize = 10) {
  return render(
    <DataTable
      label="Drops"
      columns={columns}
      data={drops}
      rowLabel={dropLabel}
      filterLabel="Search drops"
      pageSize={pageSize}
      pageSizeOptions={[2, 10]}
    />,
  );
}

/** The body rows, in the order they are shown. */
function bodyRows() {
  const body = screen.getAllByRole('rowgroup')[1];
  return within(body).getAllByRole('row');
}

describe('DataTable', () => {
  it('renders a named table with a header row, body rows and data slots', () => {
    renderDrops();
    const table = screen.getByRole('table', { name: 'Drops' });
    expect(table).toHaveAttribute('data-slot', 'table');
    expect(table.closest('[data-slot="data-table"]')).not.toBeNull();
    expect(bodyRows()).toHaveLength(5);
    expect(screen.getByText('52000 KB')).toHaveClass('text-right');
  });

  it('sorts by a column from its header and reports aria-sort', async () => {
    renderDrops();
    const header = screen.getByRole('columnheader', { name: 'Name' });
    expect(header).toHaveAttribute('aria-sort', 'none');
    expect(bodyRows()[0]).toHaveTextContent('Invoice march.pdf');

    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    expect(bodyRows()[0]).toHaveTextContent('Archive.zip');
    expect(bodyRows()[4]).toHaveTextContent('Notes.txt');

    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(header).toHaveAttribute('aria-sort', 'descending');
    expect(bodyRows()[0]).toHaveTextContent('Notes.txt');
    expect(bodyRows()[4]).toHaveTextContent('Archive.zip');
  });

  it('narrows rows with the search field and shows an empty state', async () => {
    renderDrops();
    const search = screen.getByRole('searchbox', { name: 'Search drops' });
    await userEvent.type(search, 'doc');
    const rows = bodyRows();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Invoice march.pdf');
    expect(rows[1]).toHaveTextContent('Notes.txt');

    await userEvent.clear(search);
    await userEvent.type(search, 'spreadsheet');
    expect(screen.getByText('No results.')).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(1);
  });

  it('selects rows and counts them, with an indeterminate select-all box', async () => {
    renderDrops();
    expect(screen.getByText('0 of 5 selected')).toBeInTheDocument();
    const selectAll = screen.getByRole('checkbox', { name: 'Select all rows' });
    expect(selectAll).toHaveAttribute('aria-checked', 'false');

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Beach.jpg' }));
    expect(screen.getByText('1 of 5 selected')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Select Beach.jpg' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('row', { name: /Beach\.jpg/ })).toHaveAttribute('data-state', 'selected');
    expect(selectAll).toHaveAttribute('aria-checked', 'mixed');

    await userEvent.click(selectAll);
    expect(screen.getByText('5 of 5 selected')).toBeInTheDocument();
    expect(selectAll).toHaveAttribute('aria-checked', 'true');

    await userEvent.click(selectAll);
    expect(screen.getByText('0 of 5 selected')).toBeInTheDocument();
  });

  it('moves between pages and changes the page size', async () => {
    renderDrops(2);
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(2);
    const previous = screen.getByRole('button', { name: 'Previous' });
    const next = screen.getByRole('button', { name: 'Next' });
    expect(previous).toBeDisabled();

    await userEvent.click(next);
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
    expect(bodyRows()[0]).toHaveTextContent('Notes.txt');
    expect(previous).toBeEnabled();

    await userEvent.click(next);
    expect(screen.getByText('Page 3 of 3')).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(1);
    expect(next).toBeDisabled();

    await userEvent.selectOptions(screen.getByLabelText('Rows per page'), '10');
    expect(screen.getByText('Page 1 of 1')).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(5);
  });

  it('hides a column from the column menu', async () => {
    renderDrops();
    expect(screen.getByRole('columnheader', { name: 'Kind' })).toBeInTheDocument();
    const trigger = screen.getByRole('button', { name: 'Columns' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await screen.findByRole('menu');
    const kind = screen.getByRole('menuitemcheckbox', { name: 'Kind' });
    expect(kind).toHaveAttribute('aria-checked', 'true');

    await userEvent.click(kind);
    // The menu stays open so several columns can be toggled.
    expect(screen.getByRole('menuitemcheckbox', { name: 'Kind' })).toHaveAttribute('aria-checked', 'false');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(screen.queryByRole('columnheader', { name: 'Kind' })).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
    expect(screen.queryByText('Document')).not.toBeInTheDocument();
  });

  it('demo lists 30 tasks, 8 to a page', async () => {
    render(<DataTableDemo />);
    expect(screen.getByRole('table', { name: 'Tasks' })).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 4')).toBeInTheDocument();
    expect(screen.getByText('0 of 30 selected')).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(8);
    expect(screen.getByRole('button', { name: 'New task' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Due' }));
    expect(screen.getByRole('columnheader', { name: 'Due' })).toHaveAttribute('aria-sort', 'ascending');
    expect(bodyRows()[0]).toHaveTextContent('Expire drops after an hour on the server too');
  });

  it('demo has no accessibility violations', async () => {
    const { container } = render(<DataTableDemo />);
    await expectAccessible(container);
  });
  it('opens a row on click but leaves its controls alone, and passes row props', async () => {
    const onRowClick = vi.fn();
    render(
      <DataTable
        label="Drops"
        columns={columns}
        data={drops}
        rowLabel={dropLabel}
        onRowClick={onRowClick}
        rowProps={(drop) => ({ 'data-kind': drop.kind })}
      />,
    );
    const row = screen.getByRole('row', { name: /Beach\.jpg/ });
    expect(row).toHaveAttribute('data-kind', 'Image');
    await userEvent.click(within(row).getByText('Beach.jpg'));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.calls[0][0]).toEqual(drops[1]);
    await userEvent.click(within(row).getByRole('checkbox', { name: 'Select Beach.jpg' }));
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it('lets you hold the selection yourself', async () => {
    const onRowSelectionChange = vi.fn();
    render(
      <DataTable
        label="Drops"
        columns={columns}
        data={drops}
        rowLabel={dropLabel}
        getRowId={(drop) => drop.name}
        rowSelection={{ 'Notes.txt': true }}
        onRowSelectionChange={onRowSelectionChange}
      />,
    );
    expect(screen.getByRole('checkbox', { name: 'Select Notes.txt' })).toBeChecked();
    expect(screen.getByText('1 of 5 selected')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Beach.jpg' }));
    expect(onRowSelectionChange).toHaveBeenLastCalledWith({ 'Notes.txt': true, 'Beach.jpg': true });
    // Controlled: nothing changes until the parent passes the new selection.
    expect(screen.getByRole('checkbox', { name: 'Select Beach.jpg' })).not.toBeChecked();
  });
});
