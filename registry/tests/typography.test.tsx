import { render, screen } from '@testing-library/react';

import { H1, H2, H3, Lead, Muted, Prose } from '@/components/ui/typography';
import TypographyDemo from '@/demos/typography';
import { expectAccessible } from '../../test/a11y';

describe('Typography', () => {
  it('renders the headings and text pieces', () => {
    render(
      <>
        <H1>Drops</H1>
        <H2>What changed</H2>
        <H3>Limits</H3>
        <Lead>Send a file to your other device.</Lead>
        <Muted>Updated today</Muted>
      </>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Drops' })).toHaveAttribute('data-slot', 'h1');
    expect(screen.getByRole('heading', { level: 2, name: 'What changed' })).toHaveAttribute('data-slot', 'h2');
    const h3 = screen.getByRole('heading', { level: 3, name: 'Limits' });
    expect(h3).toHaveAttribute('data-slot', 'h3');
    expect(h3.className).toContain('font-display');
    expect(screen.getByText('Send a file to your other device.')).toHaveAttribute('data-slot', 'lead');
    expect(screen.getByText('Updated today').className).toContain('text-soft');
  });

  it('styles rendered markdown through descendant selectors', () => {
    const { container } = render(
      <Prose>
        <h2>Setup</h2>
        <p>
          Run <code>drops login</code> and read the <a href="#guide">guide</a>.
        </p>
        <ul>
          <li>One</li>
        </ul>
        <blockquote>
          <p>It forgets.</p>
        </blockquote>
        <hr />
      </Prose>,
    );
    const prose = container.querySelector('[data-slot="prose"]');
    expect(prose?.tagName).toBe('DIV');
    expect(prose?.className).toContain('[&_h2]:text-[30px]');
    expect(prose?.className).toContain('[&_blockquote]:border-terra');
    expect(prose?.className).toContain('[&_pre]:bg-ink');
    expect(prose?.className).toContain('[&_code]:bg-sunken');
    expect(screen.getByRole('heading', { level: 2, name: 'Setup' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'guide' })).toHaveAttribute('href', '#guide');
    expect(screen.getByRole('list')).toBeInTheDocument();
    expect(screen.getByRole('separator')).toBeInTheDocument();
    expect(screen.getByText('drops login').tagName).toBe('CODE');
  });

  it('can render as another element', () => {
    render(
      <Prose asChild>
        <article aria-label="Release notes">
          <p>Hello</p>
        </article>
      </Prose>,
    );
    expect(screen.getByRole('article', { name: 'Release notes' })).toHaveAttribute('data-slot', 'prose');
  });

  it('demo renders a full article', () => {
    render(<TypographyDemo />);
    expect(screen.getByRole('heading', { level: 1, name: 'Drops now keeps files for a full hour' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'What changed' })).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getAllByRole('list')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'drops list' })).toBeInTheDocument();
  });

  it('demo has no accessibility violations', async () => {
    const { container } = render(<TypographyDemo />);
    await expectAccessible(container);
  });
  it('has a compact size for notes in panels', () => {
    render(
      <Prose size="compact" data-testid="notes">
        <p>Short note.</p>
      </Prose>,
    );
    const notes = screen.getByTestId('notes');
    expect(notes).toHaveAttribute('data-size', 'compact');
    expect(notes).toHaveClass('text-[15px]');
    expect(notes).not.toHaveClass('text-[17px]');
  });
});
