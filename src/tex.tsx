import katex from 'katex';
import 'katex/dist/katex.min.css';
import { useLayoutEffect, useMemo, useRef } from 'react';

/** Renders TeX with KaTeX. Bad input shows in red instead of throwing, so a half-typed formula never blanks the screen. */
export function Tex({ tex, display = true }: { tex: string; display?: boolean }) {
  const html = useMemo(
    () => katex.renderToString(tex, { displayMode: display, throwOnError: false, errorColor: 'var(--again)', strict: 'ignore' }),
    [tex, display]
  );
  const ref = useRef<HTMLSpanElement>(null);
  // a formula wider than its box is shrunk to fit, so nothing is cut off on a phone
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !display) return;
    const fit = () => {
      el.style.fontSize = '';
      const box = el.querySelector('.katex-display') as HTMLElement | null;
      if (box && box.scrollWidth > box.clientWidth) el.style.fontSize = `${Math.max(0.5, (box.clientWidth / box.scrollWidth) * 0.97)}em`;
    };
    fit();
    let live = true;
    void document.fonts?.ready.then(() => live && fit()); // widths change once the KaTeX fonts arrive
    window.addEventListener('resize', fit);
    return () => {
      live = false;
      window.removeEventListener('resize', fit);
    };
  }, [html, display]);
  return <span ref={ref} className={display ? 'tex tex-block' : 'tex'} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Korean text with inline TeX between $ signs. */
export function RichText({ text }: { text: string }) {
  return <>{text.split('$').map((p, i) => (i % 2 ? <Tex key={i} tex={p} display={false} /> : p))}</>;
}
