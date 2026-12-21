import katex from 'katex';
import 'katex/dist/katex.min.css';
import { useMemo } from 'react';

/** Renders TeX with KaTeX. Bad input shows in red instead of throwing, so a half-typed formula never blanks the screen. */
export function Tex({ tex, display = true }: { tex: string; display?: boolean }) {
  const html = useMemo(
    () => katex.renderToString(tex, { displayMode: display, throwOnError: false, errorColor: 'var(--again)', strict: 'ignore' }),
    [tex, display]
  );
  return <span className={display ? 'tex tex-block' : 'tex'} dangerouslySetInnerHTML={{ __html: html }} />;
}
