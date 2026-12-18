import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** Shows a note's Markdown. Raw HTML is never rendered, and only safe links work. */
export default function Markdown({ children }: { children: string }) {
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{ a: ({ href, children: text }) => <a href={href} target="_blank" rel="noopener noreferrer">{text}</a> }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
