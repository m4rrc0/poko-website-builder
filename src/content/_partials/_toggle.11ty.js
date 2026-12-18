import details from "./_details.11ty.js";

// `{% toggle %}…{% endtoggle %}` — the same <details> markup `_details`
// renders, but emitted as a SINGLE LINE so the tag can be dropped inside
// a markdown list item (`- {% toggle %}` → <li><details>…</details></li>),
// a blockquote, a table cell — anywhere a multiline emit would push
// continuation lines out of the container (col-0 lines end the item).
// `{% toggle "Summary" %}`, `summary`, `open`, `accordionName`, `tag`,
// class/attrs all behave exactly like `{% details %}`.
const flatten = (html) =>
  String(html ?? "")
    .split(/(<pre\b[\s\S]*?<\/pre>|<textarea\b[\s\S]*?<\/textarea>)/i)
    .map((s, i) =>
      i % 2 ? s : s.replace(/>\s*\n\s*</g, "><").replace(/\n+/g, " "),
    )
    .join("")
    .trim();

export default async function (data) {
  return flatten(await details.call(this, data));
}
