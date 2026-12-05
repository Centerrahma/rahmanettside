/** Small string helpers for the hand-written site pages in src/site. */

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapes text for HTML content and attribute values. */
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** JSON that is safe inside an inline <script>: no "</script>" or "<!--" can close it early. */
export const scriptJson = (v: unknown) =>
  JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

/** Drops HTML comments: the templates carry design notes and open questions for the board. */
export const stripComments = (html: string) => html.replace(/<!--[\s\S]*?-->\n?/g, '');

/**
 * Replaces the one match of `pattern` in `html`, and throws when there is none,
 * so a template edit that moves a marker fails loudly in tests instead of shipping stale content.
 */
export function replaceOnce(html: string, pattern: RegExp, replacement: string | ((...m: string[]) => string)): string {
  if (!pattern.test(html)) throw new Error(`Site template is missing ${pattern}`);
  pattern.lastIndex = 0;
  return html.replace(pattern, replacement as (...m: string[]) => string);
}
