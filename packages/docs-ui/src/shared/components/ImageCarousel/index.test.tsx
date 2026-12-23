import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';

import ImageCarousel, {findImageLabel} from './index';

vi.mock('@docusaurus/useDocusaurusContext', () => ({
  default: () => ({siteConfig: {customFields: {site: 'en'}}, i18n: {currentLocale: 'en'}}),
}));

function slides() {
  return [
    <p key="a"><img src="/a.png" alt="Notebook list" title="Notebooks" /></p>,
    <p key="b"><img src="/b.png" alt="Pipelines" /></p>,
    <p key="c"><img src="/c.png" alt="" title="Runs" /></p>,
  ];
}

function selectedLabel() {
  return screen.getAllByRole('tab').find(tab => tab.getAttribute('aria-selected') === 'true')?.textContent;
}

describe('ImageCarousel', () => {
  afterEach(cleanup);

  it('labels tabs from image titles, falling back to alt text', () => {
    render(<ImageCarousel>{slides()}</ImageCarousel>);
    expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual(['Notebooks', 'Pipelines', 'Runs']);
    expect(selectedLabel()).toBe('Notebooks');
    expect(findImageLabel(<p>text</p>)).toBeUndefined();
  });

  it('advances when the active progress bar finishes', () => {
    const {container} = render(<ImageCarousel interval={3000}>{slides()}</ImageCarousel>);
    const progress = container.querySelector('[role="tab"][aria-selected="true"] span[aria-hidden="true"]');
    expect(progress).toHaveStyle({animationDuration: '3000ms'});
    // jsdom has no AnimationEvent, so React listens for the vendor-prefixed name.
    fireEvent(progress!, new Event('webkitAnimationEnd', {bubbles: true}));
    expect(selectedLabel()).toBe('Pipelines');
  });

  it('stops autoplay after a tab click', () => {
    render(<ImageCarousel>{slides()}</ImageCarousel>);
    fireEvent.click(screen.getByRole('tab', {name: 'Runs'}));
    expect(selectedLabel()).toBe('Runs');
    expect(screen.getByRole('button', {name: 'Play slideshow'})).toBeInTheDocument();
  });

  it('swipes horizontally on touch screens and wraps around', () => {
    const {container} = render(<ImageCarousel>{slides()}</ImageCarousel>);
    const viewport = container.querySelector('[role="tabpanel"]')!.parentElement!.parentElement!;
    fireEvent.touchStart(viewport, {touches: [{clientX: 100, clientY: 100}]});
    fireEvent.touchEnd(viewport, {changedTouches: [{clientX: 180, clientY: 110}]});
    expect(selectedLabel()).toBe('Runs');
    fireEvent.touchStart(viewport, {touches: [{clientX: 100, clientY: 100}]});
    fireEvent.touchEnd(viewport, {changedTouches: [{clientX: 90, clientY: 200}]});
    expect(selectedLabel()).toBe('Runs');
  });

  it('supports arrow keys on the tab list', () => {
    render(<ImageCarousel>{slides()}</ImageCarousel>);
    fireEvent.keyDown(screen.getByRole('tablist'), {key: 'ArrowRight'});
    expect(selectedLabel()).toBe('Pipelines');
    fireEvent.keyDown(screen.getByRole('tablist'), {key: 'End'});
    expect(selectedLabel()).toBe('Runs');
  });

  it('hides inactive slides from assistive technology', () => {
    render(<ImageCarousel>{slides()}</ImageCarousel>);
    const panels = screen.getAllByRole('tabpanel', {hidden: true});
    expect(panels.map(panel => panel.getAttribute('aria-hidden'))).toEqual(['false', 'true', 'true']);
  });

  it('renders a single image without controls', () => {
    render(<ImageCarousel>{slides()[0]}</ImageCarousel>);
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.getByRole('img', {name: 'Notebook list'})).toBeInTheDocument();
  });
});
