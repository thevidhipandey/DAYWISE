/** Markdown without its marks, for previews and titles. */
export const toPlainText = (markdown: string) =>
  markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:#{1,6}|>|[-*+] \[[ xX]\]|[-*+]|\d+\.)\s+/gm, '')
    .replace(/(\*\*|__|~~|`)/g, '')
    .replace(/(^|\s)[*_](\S.*?)[*_](?=\W|$)/gm, '$1$2')
    .trim()
