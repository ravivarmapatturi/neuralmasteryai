import katex from 'katex';

/** Paper-quality maths in lesson text. `block` renders a centred display formula. */
export default function Tex({ children, block = false }: { children: string; block?: boolean }) {
  const html = katex.renderToString(children, { throwOnError: false, displayMode: block });
  return block
    ? <div className="lsn-tex" dangerouslySetInnerHTML={{ __html: html }} />
    : <span dangerouslySetInnerHTML={{ __html: html }} />;
}
