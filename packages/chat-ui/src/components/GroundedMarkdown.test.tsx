import React from 'react';
import {render, screen, fireEvent, cleanup} from '@testing-library/react';
import {describe, it, expect, vi, afterEach} from 'vitest';

import {GroundedMarkdown} from './GroundedMarkdown';
import type {GroundingCitation, Source} from '../types';

afterEach(cleanup);

const sources: Source[] = [
  {title: 'Vector search', url: 'https://docs.zilliz.com/docs/single-vector-search'},
  {title: 'Partition key', url: 'https://docs.zilliz.com/docs/use-partition-key'},
];

const grounding: GroundingCitation[] = [
  {paragraphIndex: 0, sourceIndices: [0, 1]},
];

const text = 'First paragraph, cited twice.\n\nSecond paragraph, uncited.';

describe('GroundedMarkdown onCitationClick', () => {
  it('reports the 0-based source index and its URL on citation click', () => {
    const onCitationClick = vi.fn();
    render(
      <GroundedMarkdown text={text} sources={sources} grounding={grounding} onCitationClick={onCitationClick} />,
    );

    fireEvent.click(screen.getByTitle('Partition key'));
    expect(onCitationClick).toHaveBeenCalledTimes(1);
    expect(onCitationClick).toHaveBeenCalledWith(1, 'https://docs.zilliz.com/docs/use-partition-key');

    fireEvent.click(screen.getByTitle('Vector search'));
    expect(onCitationClick).toHaveBeenCalledWith(0, 'https://docs.zilliz.com/docs/single-vector-search');
  });

  it('renders citations without the callback without crashing', () => {
    render(<GroundedMarkdown text={text} sources={sources} grounding={grounding} />);
    expect(screen.getByTitle('Vector search')).toBeInTheDocument();
    fireEvent.click(screen.getByTitle('Vector search'));
  });

  it('never fires for uncited or ungrounded text', () => {
    const onCitationClick = vi.fn();
    const {container} = render(
      <GroundedMarkdown text="Plain markdown, no grounding." onCitationClick={onCitationClick} />,
    );
    expect(container.querySelector('a')).toBeNull();
    expect(onCitationClick).not.toHaveBeenCalled();
  });
});

describe('GroundedMarkdown code highlighting', () => {
  it.each([false, true])('highlights Java while preserving code text (grounded: %s)', grounded => {
    const code = 'import io.milvus.v2.client.MilvusClientV2;\n\nString token = "YOUR_TOKEN";\n';
    const {container} = render(
      <GroundedMarkdown
        text={`An example.\n\n\`\`\`java\n${code}\`\`\``}
        sources={grounded ? sources : undefined}
        grounding={grounded ? grounding : undefined}
      />,
    );

    const block = container.querySelector('pre > code');
    expect(block?.textContent).toBe(code);
    expect(block?.querySelector('.token.keyword')?.textContent).toBe('import');
    expect(block?.querySelector('.token.string')?.textContent).toBe('"YOUR_TOKEN"');
  });

  it('preserves plain, unknown-language, and inline code', () => {
    const {container} = render(
      <GroundedMarkdown text={'Use `return`.\n\n```unknown\nreturn 1;\n```\n\n```\nreturn 2;\n```'} />,
    );

    expect(Array.from(container.querySelectorAll('code'), code => code.textContent))
      .toEqual(['return', 'return 1;\n', 'return 2;\n']);
    expect(container.querySelector('.token')).toBeNull();
  });
});
