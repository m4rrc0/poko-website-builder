---
translationKey: "test-table"
lang: "en"
createdAt: "2026-12-13T13:18:00.000Z"
ldType: "WebPage"
name: "Test Table"
order: 4
---

# Md Tables

***

| Col 1 | Col 2 |
| --- | --- |
| Awe | some |

{% toggle summary="## Toggle _title_ {.poko .h4}" %}
simplest toggle test
{% endtoggle %}

## A. Raw details, indented block inside item

- raw A
-
  <details>
  <summary>RAW-A</summary>
    - raw md item
    - second

  </details>
- after-a

## B. Raw details, tag on marker line

- <details>
  <summary>RAW-B</summary>
    - inner md

  </details>
- after-b

## C. toggle shortcode on marker line

- {% toggle summary="SC-C", open=true %}
- inner md
- second
{% endtoggle %}
- after-c

## D. toggle shortcode, kwargs + attrs

- {% toggle summary="SC-D", class="note", tag="div" %}
inner content
{% endtoggle %}
- after-d

## E. toggles in nested + ordered lists

- parent
    - {% toggle summary="SC-E-nested" %}
    nested content
    {% endtoggle %}
    - nested sibling

1. {% toggle summary="SC-E-ordered" %}
   ordered content
   {% endtoggle %}
2. ordered sibling

## F. positional summary + markdown-rich body

- {% toggle "SC-F positional" %}
**bold** para
- list a
- list b

{% endtoggle %}

- after-f

## G. Standalone accordion (control)

{% accordion %}
{% details summary="ONE", open=true %}
- List
- items
- welcome

Details Content

Can span multiple lines
{% enddetails %}
{% details summary="TWO", open=true %}
Second item
{% enddetails %}
{% endaccordion %}
