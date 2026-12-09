# Admin User Interface: Content Editor

The content editor: its panes and sidebar, auto-saved drafts, the slug panel, linking to the editor with dynamic default values, saving and conflict resolution, and disabling the second pane or previews. For the rest of the admin UI, see `admin-ui.md`; for custom preview templates, see `api-previews.md`.

Generated from the Sveltia CMS documentation. Do not edit by hand.

## Content Editor

Sveltia CMS provides a powerful Content Editor that allows users to create and modify content entries stored in their Git repository. This document outlines the key features and functionalities of the Content Editor.

![The Content Editor with a blog post in the Edit Pane on the left and a live preview on the right](https://sveltiacms.app/images/landing/entry-editor-light.webp?20261016)

### Features

The Content Editor includes the following features to enhance the content creation and editing experience:

#### Two-Pane Interface

If the [Preview Pane](#preview-pane) or [i18n support](#i18n-support) is enabled, the Content Editor interface splits into two panes. By default, the Edit Pane is displayed on the left side and the Preview Pane on the right, so users can see a live preview of the content while editing.

If the UI language is set to a right-to-left (RTL) language, the arrangement is reversed. That’s why the CMS UI calls them the first and second panes rather than the left and right panes.

The two-pane interface includes the following features:

- **Resizable Panes**: Users can adjust the width of each pane by dragging the divider between them, allowing them to customize their workspace according to their preferences.
- **Swappable Panes**: The small swap button in the middle of the divider switches the two panes around, so the Preview Pane can be on the left and the Edit Pane on the right. The arrangement is remembered per collection, along with the pane widths, and stays in effect until the panes are swapped back. So if the panes appear on the “wrong” side, this is why. Click the button again to restore the default order.
- **Scroll Synchronization**: When editing long entries, Sveltia CMS synchronizes the scroll position between the Edit Pane and the Preview Pane. This helps users see how the content will look as they write, without having to manually scroll both sections.
- **Click-to-Highlight**: Clicking on a field in the Preview Pane highlights the corresponding field in the Edit Pane. If the field is collapsed in the Edit Pane, it will automatically expand when clicked in the Preview Pane. This feature makes it easy to locate and edit specific fields based on their appearance in the preview.
- **Optional Second Pane**: Users who prefer to edit at full width can hide the second pane with the Show Second Pane option in the editor menu. The preview is still available then, as a Preview tab in the pane header. The pane layout is remembered and restored when the pane is shown again. See [User Settings](#user-settings) for details. Developers can also turn the second pane off for everyone; see [Disabling the Second Pane](#disabling-the-second-pane).

#### Sidebar

The Content Editor includes a sidebar that provides additional information and tools related to the content being edited. On a small screen, where the sidebar doesn’t fit, its panels are listed in the 3-dot menu and open in a sheet at the bottom of the screen. There are four panels:

- **Validation**: Shows any [field validation](https://sveltiacms.app/docs/fields#field-validation) errors in the content. Clicking an error highlights the corresponding field in the editor. Results appear when an entry is saved. The Validate button in the panel header checks the entry at any time against every rule, including the [required fields](https://sveltiacms.app/docs/workflows/editorial#required-fields) that an Editorial Workflow draft can be saved without. This way, users can see what’s still missing before the entry can be published.
- **History**: Shows the commit history of the current content file. Each commit is listed with its author and date, and with the first line of its message when the [`prompt_commit_messages`](https://sveltiacms.app/docs/backends#prompting-for-commit-messages) option is enabled. Without it, the messages the CMS writes for an entry are all the same, so they’re not shown. Clicking a commit shows a diff view of the changes made in that commit on the Git provider. Git providers don’t follow a file across a rename, so the commits made before an entry’s slug changed are only listed if the entry redirects from its earlier URL with a [redirect property](https://sveltiacms.app/docs/collections/entries/previews#redirects), e.g. `aliases`, which the CMS adds when the slug changes and the collection has the `preview_path` option. This panel is not available while using the [local development workflow](https://sveltiacms.app/docs/workflows/local).
- **Conversation**: Holds comments about the entry. This panel only appears when [Sveltia CMS Additions](https://sveltiacms.app/docs/additions) is installed. See [Conversation Panel](https://sveltiacms.app/docs/additions/collaboration#conversation-panel) for details.
- **Slug**: Shows the entry’s slug and lets users edit it. See [Slug Panel](#slug-panel) for details.
- **Backlinks**: Shows all the content files that reference the current content file via [Relation fields](https://sveltiacms.app/docs/fields/relation). Clicking a backlink opens the referenced content file in the editor. For example, users can see all blog posts that reference a specific author or tag, which can be useful for quickly navigating between related content.

More panels may be added in the future.

#### Auto-Saving Drafts

When creating or editing content, Sveltia CMS automatically saves draft backups in the browser’s local storage. This ensures that work is not lost if the user accidentally navigates away from the page or the browser crashes. Drafts are saved periodically as changes are made, and can be restored when the user returns to the editing interface.

When an entry with a backup is opened, a dialog asks whether to restore the backup or discard it. The dialog doesn’t hide the entry: you can drag it by its title bar to move it out of the way, then scroll through the entry as it is now to compare it with your backup. The entry is read-only until you answer, so a restore can’t overwrite any new edits.

A backup also keeps the folder chosen with the [path editor](https://sveltiacms.app/docs/collections/entries/nested#choosing-a-parent-folder). A new index file has a backup of its own, apart from that of a new entry.

If someone else has saved the entry since the backup was made, restoring it doesn’t silently undo their change. The editor tells you about it, and saving asks before overwriting it, as if the draft had been open all along.

Auto-saving drafts can be disabled in User Preferences.

#### Revert, Restore and Clear

The Content Editor offers three ways to start over, side by side in the 3-dot menus:

- **Revert Changes** discards the unsaved changes, bringing back the last saved values. This is useful for undoing changes made during the current editing session. Revert All Changes also brings back the entry’s folder, slugs and enabled locales, so a locale turned off isn’t deleted on the next save.
- **Restore Default** puts back the values a new entry would have, taking each field’s `default` option into account.
- **Clear** empties the values, ignoring the defaults, so that fields can be filled in from scratch. A List field is left without items and a KeyValue field without pairs. A required field then has to be filled in again before the entry can be saved.

They apply to different parts of the entry depending on the menu:

- The menu of a field applies to that field alone, including the subfields of an [Object](https://sveltiacms.app/docs/fields/object) or [List](https://sveltiacms.app/docs/fields/list) field.
- The content options menu in the header of an editor pane applies to every field in the locale shown in the pane, labeled Revert Changes, Restore Default and Clear All.
- The editor options menu at the top-right corner applies to every field in every locale, labeled Revert All Changes, Restore Default and Clear All.

Because the pane and editor menus change many fields at once, they ask for confirmation first. A field can be reverted to undo a restore or clear, until the entry is saved.

Restoring and clearing leave alone the values a user doesn’t enter:

- [Hidden](https://sveltiacms.app/docs/fields/hidden), [UUID](https://sveltiacms.app/docs/fields/uuid) and [Compute](https://sveltiacms.app/docs/fields/compute) fields
- read-only fields
- the type of a variable type Object field

The items of a [List](https://sveltiacms.app/docs/fields/list) field with the `allow_remove: false` option are kept as well, since clearing or restoring could remove them. So are those of a List field with the `allow_add: false` option when restoring, which could add items. An optional Object field that is collapsed stays collapsed.

With [i18n](https://sveltiacms.app/docs/i18n) enabled, restoring or clearing a field in the default locale does the same in the other locales where the field is duplicated. In another locale, only the fields that can be translated there are changed.

#### Slug Panel

An entry’s slug is the identifier that appears in its filename and, in most setups, in its URL on the live site. It’s usually [generated from a template](https://sveltiacms.app/docs/collections/entries/slugs#entry-slugs), such as the entry’s title.

The slug is shown in the Slug panel of the [sidebar](#sidebar), which can also be opened with the Edit Slug option in the 3-dot menu.

The slug is shown as read-only text, with a pencil button to edit it. While it’s being edited, it’s checked as the user types. A slug:

- cannot contain slashes or whitespace
- cannot already be in use by another entry in the same collection, including entries awaiting review under the [Editorial Workflow](https://sveltiacms.app/docs/workflows/editorial) and any other file stored in the collection folder — such as an entry the collection’s [`filter`](https://sveltiacms.app/docs/collections/entries/listings#filtering-entries) option leaves out, or one belonging to another collection sharing the folder
- must match the collection’s [`pattern` slug option](https://sveltiacms.app/docs/collections/entries/slugs#making-slugs-editable), if any

Press Enter or click the check mark button to apply the slug, or press Escape to cancel. Whatever is typed is normalized with the site’s [global slug options](https://sveltiacms.app/docs/collections/entries/slugs#global-slug-options). If the collection has a [`hint` slug option](https://sveltiacms.app/docs/collections/entries/slugs#making-slugs-editable), it’s shown at the top of the panel.

In a new entry, if the slug generated from the template is already used by another entry, a number is added to it, and a note below the slug says so. Users can edit the slug to choose another one, unless the collection’s [`editable` slug option](https://sveltiacms.app/docs/collections/entries/slugs#making-slugs-editable) prevents it.

If entry slugs are [localized](https://sveltiacms.app/docs/i18n/slugs), the panel has a section for each locale, like the Validation panel. Otherwise, there’s a single slug shared by every locale.

##### New Entries

In a new entry, the panel shows the slug the entry will be saved with. It follows the entry’s content as it is edited.

- A slug containing a date and time, such as `{{year}}-{{month}}-{{day}}-{{slug}}`, is shown with the [entry date](https://sveltiacms.app/docs/collections/entries/slugs#slug-template-tags) once its date field is filled in. Until then, or if the collection has no such field, it’s shown with the current date and time, and gets the date and time of the save.
- A random ID, such as `{{uuid_short}}`, is kept until the entry is saved, so the entry is saved with the slug shown.

Once a user gives a custom slug with the pencil button, it no longer follows the entry’s content. To go back to the generated slug, edit the slug and empty it.

If the collection is configured to [have users type the slug](https://sveltiacms.app/docs/collections/entries/slugs#having-users-type-the-slug), the panel shows a regular text field instead. It opens by itself when a user creates an entry, and the entry can’t be saved until a slug has been entered.

##### Saved Entries

In a saved entry, the pencil button renames the entry. The new slug takes effect when the entry is saved, and saving does three things in a single commit:

- **Renames the file.** The entry moves to the file path matching its new slug. Git records this as a rename, so the file’s history is preserved.

  For a nested entry, its folder is renamed instead, and everything below it moves along: the entries stored there and, with [entry-relative media](https://sveltiacms.app/docs/media/internal#using-entry-relative-folders), the files of each [page bundle](https://sveltiacms.app/docs/collections/entries/nested#nesting-page-bundles). The entry keeps its place in the tree. Renaming never files it under a different parent; that’s what the [Parent Folder](https://sveltiacms.app/docs/collections/entries/nested#moving-entries) field is for.

- **Adds a redirect.** If the collection has a [`preview_path`](https://sveltiacms.app/docs/collections/entries/previews#preview-paths) option, the entry’s previous URL is recorded in its data so the framework can redirect visitors from the old URL to the new one. See [Redirects](https://sveltiacms.app/docs/collections/entries/previews#redirects).
- **Updates references.** Every entry that points at this one through a [Relation field](https://sveltiacms.app/docs/fields/relation) is rewritten to reference the new slug, so no links between entries are left dangling. The Backlinks panel of the [sidebar](#sidebar) shows which entries will be updated before saving.

In a collection with [nested entries](https://sveltiacms.app/docs/collections/entries/nested) where every entry is stored as an index file, the folder holding an entry is what identifies it. So the panel shows that folder’s name, rather than the path leading to it, with a Rename Folder button. The folder is shared by every locale unless the slugs are localized.

A name is only in the way if another folder in the same parent already uses it, so the same name can appear elsewhere in the tree. Upper and lower case aren’t told apart in that check, because a repository is often checked out on a file system that treats `Docs` and `docs` as the same folder. The rules differ slightly from a slug’s. Spaces are allowed and become hyphens, while a name is rejected if it:

- starts with a dot, which would hide the folder
- has no letters or numbers left after normalization

The slug of a saved entry is shown without the pencil button where it can’t meaningfully change:

- in a collection that doesn’t allow it with the [`editable` slug option](https://sveltiacms.app/docs/collections/entries/slugs#making-slugs-editable)
- on an entry awaiting deletion under the Editorial Workflow
- in a collection with nested entries where entries don’t share one filename — with `subfolders: false`, or without the [`meta.path.index_file`](https://sveltiacms.app/docs/collections/entries/nested#choosing-a-parent-folder) option. There, an entry is identified by its whole path below the collection folder, and no part of that path belongs to the entry alone.

The panel isn’t available for entries in [file and singleton collections](https://sveltiacms.app/docs/collections/files), whose filenames are fixed in the configuration, or for [Hugo’s special index file](https://sveltiacms.app/docs/collections/entries/listings#managing-hugo-s-special-index-file).

#### Deleting an Entry

The Delete Entry option in the 3-dot menu removes a saved entry along with the files in its [entry-relative media folder](https://sveltiacms.app/docs/media/internal#using-entry-relative-folders), if it has one. When entries are files sharing a folder, a file another entry also uses is kept, such as an image a duplicated entry still points to.

Every entry that points at it through a [Relation field](https://sveltiacms.app/docs/fields/relation) is updated in the same commit, so no reference is left dangling. The confirmation dialog says how many entries will be updated. It refuses the deletion if clearing a reference would leave a required field empty or a multi-select field short of its minimum, and lists the entries and fields in the way. See [Cascading Deletions](https://sveltiacms.app/docs/fields/relation#cascading-deletions).

Under the [Editorial Workflow](https://sveltiacms.app/docs/workflows/editorial), the deletion is staged in a pull request instead of being committed right away.

The option isn’t offered in [file and singleton collections](https://sveltiacms.app/docs/collections/files), or in collections where [entry deletion is disabled](https://sveltiacms.app/docs/collections/entries/operations#disabling-creation-and-deletion). To delete several entries at once, [select them in the entry list](https://sveltiacms.app/docs/ui/content-library#bulk-actions).

#### View on Live Site

The 3-dot menu in the Content Editor includes a View on Live Site option. This allows users to quickly open the live version of the entry being edited, making it easy to check how the current content appears on the actual website.

#### View Source

When Developer Mode is enabled, the 3-dot menu in the Content Editor provides a View Source option. This allows users to quickly open the source file of the entry or asset in the Git repository, making it easy to review or edit the raw content.

#### I18n Support

If [internationalization](https://sveltiacms.app/docs/i18n) (i18n) is enabled in the Sveltia CMS configuration, the Content Editor provides support for managing translations of the content. Users can switch between different language versions of the content being edited, making it easy to create and maintain multilingual sites.

- **Language Switcher**: A language switcher is available in the editor interface, allowing users to select the desired language for editing and preview. If there are any errors or missing translations, they will be indicated in the switcher.
- **Translate Button**: A Translate button is provided to translate all or specific text-type fields using a third-party [translation service](https://sveltiacms.app/docs/integrations/translations). This feature can help speed up the process of creating translations for the content.
- **Copy Button**: A Copy button is available to copy content from one language version to another, facilitating the translation process.

See also the [Linking to Content Editor](#linking-to-content-editor) section for information on setting the editor pane locale via URL.

#### Keyboard Shortcuts

Sveltia CMS includes several keyboard shortcuts to enhance productivity while editing content.

- Save an entry: `Ctrl+S` (Windows/Linux) or `Command+S` (macOS)
- Cancel entry editing: `Escape`

Standard keyboard shortcuts are also available in the Markdown editor, including `Ctrl+B`/`Command+B` for bold text, `Ctrl+I`/`Command+I` for italics, `Ctrl+K`/`Command+K` to insert a link and `Tab` to indent a list item. The bold, italic and link shortcuts work in both the rich text and raw Markdown editing modes. `Ctrl+Shift+V`/`Command+Shift+V` (`Command+Option+Shift+V` in Safari) [pastes the text on the clipboard as Markdown](https://sveltiacms.app/docs/fields/richtext#editor), converting it to formatted content in the rich text mode.

### Linking to Content Editor

Sveltia CMS supports linking directly to specific states of the Content Editor using URL query parameters. This can be useful for sharing links to specific entries or pre-filling fields when creating new entries.

#### Opening Specific Entries

Links can point directly to the Content Editor for a specific entry in an [entry collection](https://sveltiacms.app/docs/collections/entries) using the following URL format:

```
https://YOUR_DOMAIN/admin/#/collections/COLLECTION_NAME/entries/ENTRY_ID
```

Where `ENTRY_ID` is the entry’s file path within the collection folder, without the file extension. The same format works for a [file/singleton collection](https://sveltiacms.app/docs/collections/files), where `ENTRY_ID` is the file’s `name` in the configuration.

**Migrating from Netlify/Decap CMS**

Netlify/Decap CMS also accepts a shorthand for the same link, which it documents alongside its Open Authoring feature:

```
https://YOUR_DOMAIN/admin/#/edit/COLLECTION_NAME/ENTRY_ID
```

Sveltia CMS accepts it too and redirects to the URL above, so any link already shared keeps working. Use the full format for new links.

#### Dynamic Default Values

Sveltia CMS supports dynamic default values passed with URL query parameters. This allows pre-filling certain fields when creating new entries in an [entry collection](https://sveltiacms.app/docs/collections/entries).

The URL format for pre-filling fields is as follows:

```
https://YOUR_DOMAIN/admin/#/collections/COLLECTION_NAME/new?field1=value1&field2=value2
```

Where `field1`, `field2`, etc. are the names of the fields to pre-fill with `value1`, `value2`, etc. Some notes on using this feature:

- Make sure to [URL-encode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent) the parameter values.
- Use dot notation to target nested fields (e.g. `author.name=John%20Doe`). An optional Object field is created when one of its fields gets a value this way.
- Use a comma-separated list (e.g. `tags=value1,value2`) or multiple query parameters (e.g. `tags=value1&tags=value2`) for multi-select fields. In a List field with a single `field`, each value is converted to the type the subfield takes, e.g. a number for a Number subfield or `true` and `false` for a Boolean subfield.

For example, given the following collection configuration:

```yaml YAML
collections:
  - name: posts
    label: Posts
    folder: /content/posts
    fields:
      - name: title
        label: Title
      - name: author
        label: Author
        widget: object
        fields:
          - name: name
            label: Name
      - name: body
        label: Body
        widget: richtext
```

```toml TOML
[[collections]]
name = "posts"
label = "Posts"
folder = "/content/posts"
[[collections.fields]]
name = "title"
label = "Title"
[[collections.fields]]
name = "author"
label = "Author"
widget = "object"
[[collections.fields.fields]]
name = "name"
label = "Name"
[[collections.fields]]
name = "body"
label = "Body"
widget = "richtext"
```

```json JSON
{
  "collections": [
    {
      "name": "posts",
      "label": "Posts",
      "folder": "/content/posts",
      "fields": [
        { "name": "title", "label": "Title" },
        {
          "name": "author",
          "label": "Author",
          "widget": "object",
          "fields": [{ "name": "name", "label": "Name" }]
        },
        { "name": "body", "label": "Body", "widget": "richtext" }
      ]
    }
  ]
}
```

```js JavaScript
{
  collections: [
    {
      name: "posts",
      label: "Posts",
      folder: "/content/posts",
      fields: [
        { name: "title", label: "Title" },
        {
          name: "author",
          label: "Author",
          widget: "object",
          fields: [{ name: "name", label: "Name" }],
        },
        { name: "body", label: "Body", widget: "richtext" },
      ],
    },
  ],
}
```

The following URL will open the new entry editor with the `title`, `author.name` and `body` fields pre-filled:

```
https://example.com/admin/#/collections/posts/new?title=My%20First%20Post&author.name=John%20Doe&body=Hello%2C%20world!
```

#### Editor Pane Locale

By default, Sveltia CMS uses the default locale for the Content Editor pane. However, a different locale can be specified for the editor pane using a URL query parameter when [i18n support](https://sveltiacms.app/docs/i18n) is enabled.

To set the editor pane locale, append the `_locale` query parameter to the CMS URL with the desired locale code. For example, to open the editor pane in French (`fr`), use the following URL:

```
https://YOUR_DOMAIN/admin/#/collections/COLLECTION_NAME/entries/ENTRY_ID?_locale=fr
```

For a new entry:

```
https://YOUR_DOMAIN/admin/#/collections/COLLECTION_NAME/new?_locale=fr
```

The query parameter can be combined with [dynamic default values](#dynamic-default-values) to pre-fill field values via URL.

#### Entry Slug

When creating a new entry, a slug can also be given with the `_slug` query parameter. For example:

```
https://YOUR_DOMAIN/admin/#/collections/COLLECTION_NAME/new?title=My%20First%20Post&_slug=2025-06-15-my-first-post
```

The slug is only used if the collection allows users to edit the slug when creating an entry, which is the default. See [Making Slugs Editable](https://sveltiacms.app/docs/collections/entries/slugs#making-slugs-editable).

It shows up in the [Slug panel](#slug-panel) like a slug typed by the user, and it’s checked the same way when the entry is saved. If slugs are localized, it applies to the default locale.

### Saving Behavior

#### Save and Publish Options

When the `skip_ci` backend option is enabled, the Save button in the Content Editor has a dropdown menu that allows users to choose between two saving options. See the [Disabling Automatic Deployments](https://sveltiacms.app/docs/deployments#disabling-automatic-deployments) section for more details.

#### Auto-Close Editor

When a user saves changes, the Content Editor automatically closes the editing interface and returns to the collection or file list. This streamlines the workflow by reducing the number of clicks needed to return to the main interface after saving. Users who prefer to stay in the editor after saving can change this behavior in User Preferences.

#### Conflict Resolution

Several people can work on a site at the same time. Sveltia CMS keeps an eye on the repository so that a change one of them pushes isn’t lost when another saves over it:

- **When a user opens an entry**, the branch is checked for new commits, so they start from the entry as it is, not as it was when they signed in.
- **While a user edits**, the check is repeated every minute and whenever they come back to the tab. It’s a single small request to the backend, and only files that have actually changed are fetched. So the entry and asset lists follow the repository without a reload.

  If someone changes the entry that is open, a notice appears at the top of the editor saying who changed it and when. Reload Entry starts over from their version, after asking if there are unsaved changes. Dismissing the notice lets the user carry on with their own.

- **When a user saves**, the branch is checked once more. If the entry has been changed or deleted since it was opened, a dialog says so, and nothing is written until the user chooses Save Anyway. Saving over a change replaces it with theirs; saving a deleted entry creates it again.
- **On GitHub**, the commit also names the branch head it expects, so a commit against a branch that moved in the last moment is refused by GitHub rather than applied. Sveltia CMS then explains what happened, and saving again picks the other change up first.

Under the [Editorial Workflow](https://sveltiacms.app/docs/workflows/editorial), an unpublished entry lives on a branch named after the entry, not after the editor. So two people working on the same entry share it.

That branch is checked when the entry is saved. If the entry has been changed on it since the draft was opened, the same dialog appears, and nothing is written until the user chooses Save Anyway. A push to the branch at the last moment is caught too:

- On GitHub, the commit names the commit the entry was loaded or saved at, so GitHub refuses the save in the same way.
- Gitea and Forgejo can’t be told what to build on. Instead, the CMS checks that the branch still points at that commit right before saving, and refuses the save otherwise. Saving again reads the entry back first.

A conflict with the configured branch itself, if any, is dealt with when the entry is published. Publishing also checks that the pull request holds nothing the CMS hasn’t shown; see [Checks Before Publishing](https://sveltiacms.app/docs/workflows/editorial#checks-before-publishing).

The checks made while an entry is open watch the configured branch only. So a colleague’s commit to a shared workflow branch is caught at the point of saving, rather than reported in the editor beforehand.

Changes made to the same entry in the [local development workflow](https://sveltiacms.app/docs/workflows/local) aren’t detected at all.

### Disabling the Second Pane

By default, the Content Editor shows a [second pane](#two-pane-interface) next to the Edit Pane whenever there’s something to put in it: the preview, or another locale’s Edit Pane when [i18n support](#i18n-support) is enabled.

To keep the editor to a single pane for everyone, set the `second_pane` option to `false`. Users then can’t turn the second pane on with the Show Second Pane option in the editor menu.

The preview, unless [disabled](#disabling-previews), stays available in the single pane. A Preview tab appears in the pane header, after the locale tabs, or next to an Edit tab if the entry has a single locale. Other locales are edited by switching the pane to them with the [language switcher](#i18n-support).

To turn off the second pane globally, add the following configuration to the top level of the `config.yml` file:

```yaml YAML
editor:
  second_pane: false
```

```toml TOML
[editor]
second_pane = false
```

```json JSON
{
  "editor": {
    "second_pane": false
  }
}
```

```js JavaScript
{
  editor: {
    second_pane: false,
  },
}
```

Like the [`preview` option](#disabling-previews), `second_pane` can also be set on a specific collection, a file in a file collection or a [Hugo index file](https://sveltiacms.app/docs/collections/entries/listings#managing-hugo-s-special-index-file), where it overrides the option set at a higher level. For example, the following configuration turns the second pane off for the `blog` collection only:

```yaml YAML
collections:
  - name: blog
    label: Blog
    folder: /content/blog
    editor:
      second_pane: false
```

```toml TOML
[[collections]]
name = "blog"
label = "Blog"
folder = "/content/blog"
[collections.editor]
second_pane = false
```

```json JSON
{
  "collections": [
    {
      "name": "blog",
      "label": "Blog",
      "folder": "/content/blog",
      "editor": {
        "second_pane": false
      }
    }
  ]
}
```

```js JavaScript
{
  collections: [
    {
      name: "blog",
      label: "Blog",
      folder: "/content/blog",
      editor: {
        second_pane: false,
      },
    },
  ],
}
```

### Preview Pane

Sveltia CMS offers several options for customizing and controlling the real-time preview feature in the Content Editor.

#### Customizing Previews

Without customization, the Preview Pane uses the default styles and templates provided by Sveltia CMS. This is because the CMS cannot determine how the site is built due to its framework-agnostic, headless nature. The default preview is a basic rendering of the content and may differ from the live site’s appearance.

However, developers can customize it to better match the live site’s appearance and behavior. This can be done by providing custom styles and templates for the Preview Pane.

- [Custom Preview Styles](https://sveltiacms.app/docs/api/preview-styles): Register custom CSS styles for the Preview Pane, allowing for better visual fidelity with the live site.
- [Custom Preview Templates](https://sveltiacms.app/docs/api/preview-templates): Create custom preview templates for specific collections or files, allowing for tailored preview experiences.

Currently, there is no simple way to embed the development server’s rendered pages in the Preview Pane. We are exploring the possibility of adding live preview functionality in [issue #169](https://github.com/sveltia/sveltia-cms/issues/169).

#### Disabling Previews

Previews are enabled by default. You can disable them at the following levels:

##### Global

Add the following configuration to the top level of the `config.yml` file:

```yaml YAML
editor:
  preview: false
```

```toml TOML
[editor]
preview = false
```

```json JSON
{
  "editor": {
    "preview": false
  }
}
```

```js JavaScript
{
  editor: {
    preview: false,
  },
}
```

##### Collection-Level

Add the same `editor` option to a specific collection in the `config.yml` file:

```yaml YAML
collections:
  - name: blog
    label: Blog
    folder: /content/blog
    editor:
      preview: false
```

```toml TOML
[[collections]]
name = "blog"
label = "Blog"
folder = "/content/blog"
[collections.editor]
preview = false
```

```json JSON
{
  "collections": [
    {
      "name": "blog",
      "label": "Blog",
      "folder": "/content/blog",
      "editor": {
        "preview": false
      }
    }
  ]
}
```

```js JavaScript
{
  collections: [
    {
      name: "blog",
      label: "Blog",
      folder: "/content/blog",
      editor: {
        preview: false,
      },
    },
  ],
}
```

##### File-Level

Add the same `editor` option to a specific file in the `config.yml` file:

```yaml YAML
files:
  - name: about
    label: About Page
    file: /content/about.md
    editor:
      preview: false
```

```toml TOML
[[files]]
name = "about"
label = "About Page"
file = "/content/about.md"
[files.editor]
preview = false
```

```json JSON
{
  "files": [
    {
      "name": "about",
      "label": "About Page",
      "file": "/content/about.md",
      "editor": {
        "preview": false
      }
    }
  ]
}
```

```js JavaScript
{
  files: [
    {
      name: "about",
      label: "About Page",
      file: "/content/about.md",
      editor: {
        preview: false,
      },
    },
  ],
}
```

##### Field-Level

Add the `preview` option to a specific field in the `config.yml` file:

```yaml YAML
fields:
  - name: body
    label: Body
    widget: richtext
    preview: false
```

```toml TOML
[[fields]]
name = "body"
label = "Body"
widget = "richtext"
preview = false
```

```json JSON
{
  "fields": [
    {
      "name": "body",
      "label": "Body",
      "widget": "richtext",
      "preview": false
    }
  ]
}
```

```js JavaScript
{
  fields: [
    {
      name: "body",
      label: "Body",
      widget: "richtext",
      preview: false,
    },
  ],
}
```

#### User Settings

End-users can control the editor layout in the CMS UI using the menu located at the top-right corner of the editor interface. These preferences are saved in the browser, allowing users to maintain their preferred layout across sessions.

- **Show Second Pane**: Shows or hides the [second pane](#two-pane-interface), giving the Edit Pane the full width of the editor when it’s off. The option is unavailable when there’s nothing to put in the second pane — that is, when the entry has neither a preview nor a second locale — or when the second pane is [disabled](#disabling-the-second-pane) in the configuration. The pane layout is remembered per collection and restored when the option is turned back on, including any width set by dragging the divider and whether the panes have been swapped.
- **Show Preview**: Chooses whether the preview is shown. It appears in the second pane, or as a Preview tab in the pane header while the second pane is hidden. When [i18n support](#i18n-support) is enabled, turning it off puts another locale’s Edit Pane in the second pane instead.
- **Sync Scrolling**: Turns scroll synchronization between the two panes on or off. This is enabled by default.

Sync Scrolling only takes effect while the second pane is visible, so it’s unavailable when Show Second Pane is turned off.

These are display preferences only. To disable previews or the second pane for everyone, use the configuration options described under [Disabling Previews](#disabling-previews) and [Disabling the Second Pane](#disabling-the-second-pane).

Source: https://sveltiacms.app/docs/ui/content-editor
