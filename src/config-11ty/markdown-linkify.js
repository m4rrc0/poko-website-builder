// Shared linkify setup for both the Eleventy md library (eleventy.config.js)
// and the CMS preview renderer (cms-config/preview/preview-md.js), mirroring
// markdown-containers.js — one module, no drift between site and preview.
//
// linkify only DETECTS links; `mailto:` output is routed through the same
// emailObfuscate pipeline as the `emailLink` filter via renderer rules.
// The obfuscated href is entity-encoded, so it must be emitted raw from a
// render rule — assigning it to a token attr would double-escape `&`.
import obfuscateEmail from "../utils/emailObfuscate.js";

export function setupLinkify(md) {
  md.set({ linkify: true });
  // fuzzyLink off: bare `host.tld` stays plain text (schemed urls and emails
  // still linkify). Also dodges the linkify-it 6.x fuzzy-regex regression
  // (markdown-it/linkify-it#126) should a future dep bump land on it.
  md.linkify.set({ fuzzyLink: false });

  const { escapeHtml } = md.utils;
  const defaultLinkOpen =
    md.renderer.rules.link_open ??
    ((tokens, idx, options, env, self) =>
      self.renderToken(tokens, idx, options));
  const defaultText =
    md.renderer.rules.text ??
    ((tokens, idx) => escapeHtml(tokens[idx].content));

  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const href = tokens[idx].attrGet("href") ?? "";
    if (href.slice(0, 7).toLowerCase() !== "mailto:") {
      return defaultLinkOpen(tokens, idx, options, env, self);
    }
    // markdown-it does not normalize scheme case (`MAILTO:` stays verbatim) —
    // match case-insensitively or the address leaks unobfuscated. Split on the
    // first `?` only so query values containing `?` survive.
    const queryIndex = href.indexOf("?", 7);
    const address = href.slice(7, queryIndex < 0 ? undefined : queryIndex);
    const query = queryIndex < 0 ? "" : href.slice(queryIndex + 1);
    const email = decodeURIComponent(address);
    const { subject, body, cc, bcc } = Object.fromEntries(
      new URLSearchParams(query),
    );
    const obfuscated = obfuscateEmail(email, { subject, body, cc, bcc });
    // An inner text matching the address (`foo@bar.com`, `<foo@bar.com>`,
    // `[foo@bar.com](mailto:foo@bar.com)`) gets the reversed/decoy markup;
    // custom labels (`[Contact](mailto:a@b.c)`) render untouched.
    const next = tokens[idx + 1];
    if (next?.type === "text" && next.content === email) {
      next.__obfuscatedInner = obfuscated.inner;
    }
    return `<a href="${obfuscated.href}" target="_blank">`;
  };

  md.renderer.rules.text = (tokens, idx, options, env, self) =>
    tokens[idx].__obfuscatedInner ??
    defaultText(tokens, idx, options, env, self);

  return md;
}
