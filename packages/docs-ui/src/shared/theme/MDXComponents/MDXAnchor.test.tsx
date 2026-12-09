import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, render, screen} from '@testing-library/react';

const {collectAnchor} = vi.hoisted(() => ({collectAnchor: vi.fn()}));

vi.mock('@docusaurus/useBrokenLinks', () => ({
  default: () => ({collectAnchor, collectLink: vi.fn()}),
}));

import MDXAnchor from './MDXAnchor';

afterEach(() => {
  cleanup();
  collectAnchor.mockClear();
});

describe('MDXAnchor', () => {
  it('registers a bare <a id> as a navigable anchor', () => {
    render(<MDXAnchor id="Queries-accelerated-by-TRIE" />);
    expect(collectAnchor).toHaveBeenCalledWith('Queries-accelerated-by-TRIE');
    expect(document.getElementById('Queries-accelerated-by-TRIE')).not.toBeNull();
  });

  it('renders links without an id and collects nothing', () => {
    render(<MDXAnchor href="/docs/foo">Foo</MDXAnchor>);
    expect(collectAnchor).not.toHaveBeenCalled();
    expect(screen.getByRole('link', {name: 'Foo'})).toHaveAttribute('href', '/docs/foo');
  });
});