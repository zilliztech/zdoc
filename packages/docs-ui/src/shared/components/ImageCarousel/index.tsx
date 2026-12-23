import React, {
  Children,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import clsx from 'clsx';
import {Pause, Play} from 'lucide-react';
import {useDocsUiText} from '../../i18n/uiText';
import styles from './styles.module.css';

const SWIPE_DISTANCE = 48;

/** Tab label for a slide: the first nested image's title, falling back to its alt text. */
export function findImageLabel(node: ReactNode): string | undefined {
  if (!isValidElement(node)) return undefined;
  const props = node.props as {src?: unknown; title?: unknown; alt?: unknown; children?: ReactNode};
  if (typeof props.src === 'string') {
    for (const value of [props.title, props.alt]) {
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
  }
  for (const child of Children.toArray(props.children)) {
    const label = findImageLabel(child);
    if (label) return label;
  }
  return undefined;
}

/**
 * Slideshow of the Markdown images placed between its tags, one slide per
 * paragraph. Autoplay advances when the active tab's progress bar finishes,
 * pauses while hovered, focused, or off screen, stops after manual navigation,
 * and is disabled under prefers-reduced-motion.
 */
export default function ImageCarousel({
  interval = 5000,
  children,
}: {
  interval?: number;
  children?: ReactNode;
}): ReactNode {
  const text = useDocsUiText();
  const id = useId();
  const slides = Children.toArray(children).filter(isValidElement);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const [visible, setVisible] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const touchStart = useRef<{x: number; y: number} | null>(null);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) setPlaying(false);
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        // Off-track slides never meet the lazy-loading threshold on their own.
        if (entry.isIntersecting) {
          el.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach(img => {
            img.loading = 'eager';
          });
        }
      },
      {threshold: 0.5},
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (slides.length === 0) return null;
  if (slides.length === 1) return <div className={styles.carousel}>{slides[0]}</div>;

  const count = slides.length;
  const labels = slides.map((slide, i) => findImageLabel(slide) ?? String(i + 1));
  const running = playing && !held && visible;
  const show = (next: number) => setIndex((next + count) % count);
  const navigate = (next: number) => {
    setPlaying(false);
    show(next);
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: count - 1,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const next = (keys[event.key] + count) % count;
    navigate(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div
      ref={rootRef}
      className={styles.carousel}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={event => {
        if (event.target.matches?.(':focus-visible')) setHeld(true);
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeld(false);
      }}>
      <div className={styles.header}>
        <div className={styles.tabs} role="tablist" onKeyDown={onTabKeyDown}>
          {labels.map((label, i) => (
            <button
              key={i}
              ref={el => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={i === index}
              aria-controls={`${id}-slide-${i}`}
              tabIndex={i === index ? 0 : -1}
              className={clsx(styles.tab, i === index && styles.tabActive)}
              onClick={() => navigate(i)}>
              {i === index && (
                <span
                  key={index}
                  className={clsx(styles.progress, playing && styles.progressRunning)}
                  style={{animationDuration: `${interval}ms`, animationPlayState: running ? 'running' : 'paused'}}
                  onAnimationEnd={() => show(index + 1)}
                  aria-hidden="true"
                />
              )}
              <span className={styles.tabLabel}>{label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className={styles.toggle}
          aria-label={playing ? text.carousel.pause : text.carousel.play}
          onClick={() => setPlaying(value => !value)}>
          {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
        </button>
      </div>
      <div
        className={styles.viewport}
        onTouchStart={event => {
          const touch = event.touches[0];
          touchStart.current = {x: touch.clientX, y: touch.clientY};
        }}
        onTouchEnd={event => {
          const start = touchStart.current;
          touchStart.current = null;
          const touch = event.changedTouches[0];
          if (!start || !touch) return;
          const dx = touch.clientX - start.x;
          if (Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(touch.clientY - start.y)) {
            navigate(dx < 0 ? index + 1 : index - 1);
          }
        }}>
        <div className={styles.track} style={{transform: `translateX(-${index * 100}%)`}}>
          {slides.map((slide, i) => (
            <div
              key={i}
              id={`${id}-slide-${i}`}
              role="tabpanel"
              aria-labelledby={`${id}-tab-${i}`}
              aria-hidden={i !== index}
              className={styles.slide}>
              {slide}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
