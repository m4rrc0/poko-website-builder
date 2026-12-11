---
translationKey: "index"
lang: "en"
createdAt: "2026-12-11T08:02:00.000Z"
ldType: "WebPage"
name: "index"
sections:
  - type: "sectionRaw"
    content: "## Title in raw section


      This section should be contrast"
    sectionWrapper:
      variant:
        - "palette--contrast"
order: 1
---

# Title in the body field

{% wrapper class="palette--contrast" %}
## Wrapper in body
{% endwrapper %}

{% sectionFlow class="palette--contrast" %}
{% sectionHeader  %}
## Section flow in body
{% endsectionHeader %}
{% flow  %}
{% flowItem  %}
### Item 1
{% endflowItem %}
{% endflow %}

{% endsectionFlow %}

{% sections %}{% endsections %}
