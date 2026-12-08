export default async function ({
  type,
  content,
  tag,
  class: className,
  attributes,
  __cascade,
  ...attrs
}) {
  const njkAttrs = [
    ...Object.entries({ tag, class: className, ...attrs })
      .filter(([_, value]) => value != null && value !== false && value !== "")
      .map(([key, value]) => (value === true ? key : `${key}="${value}"`)),
    ...(attributes ? [attributes] : []),
  ].join(", ");

  return `{% ${type} ${njkAttrs || ""} %}
${content}
{% end${type} %}`;
}
