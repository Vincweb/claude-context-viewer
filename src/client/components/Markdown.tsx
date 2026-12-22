import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** A URL leaves the machine; anything else is a path on disk and can be followed here. */
const isExternal = (href: string) => /^(https?:|mailto:|tel:|data:)/i.test(href)

/**
 * Markdown as React elements, never raw HTML, so a file cannot script the page. A relative link
 * is a path on disk, not a URL: it is handed to `onFollow` instead of being left to the browser.
 * The default export is what lets the page fetch this, and the parser it brings, on first use.
 */
const Markdown = ({ text, onFollow }: { text: string; onFollow: (href: string) => void }) => (
  <ReactMarkdown
    remarkPlugins={[remarkGfm]}
    components={{
      a: ({ node, href, children, ...props }) => {
        if (!href) return <span>{children}</span>
        if (isExternal(href))
          return (
            <a {...props} href={href} target="_blank" rel="noreferrer">
              {children}
            </a>
          )
        // A bare fragment points inside this same file; there is nothing to open.
        if (href.startsWith('#'))
          return <span className="text-muted underline decoration-dotted">{children}</span>
        return (
          <button
            type="button"
            onClick={() => onFollow(href)}
            title={href}
            className="cursor-pointer text-accent underline decoration-dotted underline-offset-2 transition-colors hover:text-clay"
          >
            {children}
          </button>
        )
      },
      // No fetching on open: an image URL in someone's CLAUDE.md is shown, not loaded — this
      // page promises that nothing leaves the machine.
      img: ({ alt, src }) => (
        <span className="font-mono text-[12px] text-muted">
          [{alt || 'image'}: {typeof src === 'string' ? src : ''}]
        </span>
      ),
    }}
  >
    {text}
  </ReactMarkdown>
)

export default Markdown
