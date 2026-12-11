import MarkdownIt from 'markdown-it'

const renderer = new MarkdownIt({html: true, linkify: false, typographer: false})

// `?? ''`, not `|| ''`: callers pass scalar spec values straight through, and
// a numeric 0 is real content — the REST enum dropdowns feed values through
// this renderer, where `|| ''` turned an `enum: [0]` response code into an
// empty string that RestSpecs then filtered out, leaving an empty select.
export function renderMarkdownHtml(markdown) {
  return renderer.render(String(markdown ?? ''))
}
