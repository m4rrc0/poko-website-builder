# Admin User Interface

The admin UI overview, themes, localization, keyboard shortcuts and accessibility, plus the content library, asset library and config editor. For the content editor, see `admin-ui-content-editor.md`.

Generated from the Sveltia CMS documentation. Do not edit by hand.

## User Interface Overview

This section provides an overview of the application user interface (UI) of Sveltia CMS. It covers the main features and components of the UI, including navigation, content editing, asset management and customization options.

![The Sveltia CMS interface, with the global navigation bar at the top, the collection list on the left and a list of blog posts on the right](https://sveltiacms.app/images/landing/entry-list-light.webp?20261016)

### Accessing the Admin UI

The Sveltia CMS admin user interface is accessed by navigating to the URL where the `index.html` file in the static files folder is deployed. For example, if the site is deployed to `https://example.com` and Sveltia CMS is placed in the `admin` folder, it is available at `https://example.com/admin/`.

### Main Components

#### Login Screen

The login screen allows users to authenticate with the configured backend using the regular OAuth flow or an access token. See each [backend documentation](https://sveltiacms.app/docs/backends) for more details on authentication methods.

When working locally, the [local workflow](https://sveltiacms.app/docs/workflows/local) option is also available, allowing users to select a local folder for storing content.

Users can sign in using the OAuth flow even locally. The OAuth client should allow `http://localhost` as a valid redirect URI for this to work.

#### Navigation

The Sveltia CMS UI features a global navigation bar at the top of the screen, providing easy access to key sections of the application listed below. It also includes a user menu for account settings and preferences.

There is also the Quick Add button (`+` icon) in the navigation bar, which allows users to quickly create a new entry or upload new assets from anywhere in the CMS.

#### Main Pages

The Sveltia CMS UI consists of several main pages:

- [Content Library](https://sveltiacms.app/docs/ui/content-library): Manage and organize content entries.
- [Content Editor](https://sveltiacms.app/docs/ui/content-editor): Create and edit content entries.
- [Asset Library](https://sveltiacms.app/docs/ui/asset-library): Manage and upload media assets.
- [Editorial Workflow](https://sveltiacms.app/docs/workflows/editorial#editorial-workflow-page): Manage entries before they are published or deleted. This page only appears when the advanced workflow is enabled.
- [Administration](https://sveltiacms.app/docs/additions/administration): Manage users, roles, sign-in options, domains, the connection to the Git host and other settings. These sections only appear when [Sveltia CMS Additions](https://sveltiacms.app/docs/additions) is installed and the user has the admin role. The page also has the [Configuration Editor](https://sveltiacms.app/docs/ui/config-editor) when working with a local repository or in [Developer Mode](#developer-mode).

#### Account Menu

The account menu is accessible from the user avatar in the navigation bar. It provides access to:

- A link to the user’s profile page (if supported by the backend).
- A link to the live site. It points to the [`display_url`](https://sveltiacms.app/docs/customization#display-url) or [`site_url`](https://sveltiacms.app/docs/customization#site-url) configuration option value, in that order of precedence.
- User Settings, including appearance, language, Content Editor preferences and Developer Mode.
- Keyboard shortcuts reference.
- Sign In with Mobile option, which shows a QR code for passwordless sign-in on mobile devices.
- Sign Out option to log out of the CMS.

#### Settings Dialog

Users can personalize the application with various settings, including appearance and language. Developer Mode can also be enabled in the Developer tab, which enables certain features and displays the CMS version number. When [working with a local repository](https://sveltiacms.app/docs/workflows/local), the Developer tab also lets you turn on [Git commits](https://sveltiacms.app/docs/workflows/local#git-commits).

With [Sveltia CMS Additions](https://sveltiacms.app/docs/additions), the Account tab lets users change their name and password. See [Your Account](https://sveltiacms.app/docs/additions/users#your-account).

The Data Management tab has a Clear Data section:

- **Clear File Cache** deletes the locally cached file contents and image thumbnails.
- **Erase All Data** removes everything the CMS keeps in the user’s browser, including unsaved drafts, settings and the sign-in state.

Neither affects anything already saved to the repository.

### General Features

Content editing in Sveltia CMS is designed to be intuitive and efficient. Key features include:

#### Themes

Users can switch between light and dark themes in the CMS interface. The theme setting is **Automatic** by default, meaning the CMS follows the system’s light or dark appearance and switches with it right away. Users can pick Dark or Light at any time in the application settings.

More appearance options may be added in future releases.

#### Localization

The CMS interface is available in various languages. The language setting is **Automatic** by default, meaning the CMS follows the language set in the browser — and switches as soon as it changes, without a page reload. Users can pick a specific language at any time in the application settings, and the CMS will remember the choice for future sessions.

Currently, the following languages are available:

<div class="list-columns">

- Arabic
- Bulgarian
- Catalan
- Chinese (China)
- Chinese (Taiwan)
- Croatian
- Czech
- Danish
- Dutch
- English (Canada)
- English (South Africa)
- English (UK)
- English (US)
- Finnish
- French
- German
- Greek
- Hebrew
- Hindi
- Hungarian
- Italian
- Japanese
- Korean
- Norwegian Bokmål
- Persian
- Polish
- Portuguese (Brazil)
- Portuguese (Portugal)
- Russian
- Slovak
- Spanish (Colombia)
- Spanish (Spain)
- Swedish
- Turkish
- Ukrainian
- Vietnamese

</div>

If a user has picked a specific language and the browser’s language later becomes available, the CMS will prompt the user to switch to it. The prompt doesn’t appear on the Automatic setting, which already follows the browser. If the user dismisses it, they can still change the language in the application settings.

**Compatibility Note**

These languages supported in Decap CMS are not yet available in Sveltia CMS: Lithuanian, Macedonian, Norwegian Nynorsk, [Romanian](https://github.com/sveltia/sveltia-cms/issues/711), Serbian (Cyrillic), Slovenian, Thai

Unlike Netlify CMS and Decap CMS, Sveltia CMS does not require developers to configure the app UI locale. The CMS automatically detects and applies the user’s preferred language based on their browser settings. The `CMS.registerLocale` API method is a no-op and the `locale` configuration option is ignored in Sveltia CMS.

**CSP Consideration**

If the site uses a strict Content Security Policy (CSP), you may need to add the `connect-src` directive with the value `https://unpkg.com` to the CSP header. This allows the CMS to retrieve locale files for the admin interface other than English (US). See the [Setting up Content Security Policy](https://sveltiacms.app/docs/security#setting-up-content-security-policy) section for more details.

**Localizers Wanted**

Interested in contributing to Sveltia CMS localization? We welcome contributions from the community! Contributors can help translate the CMS interface into their language. Check out the [localization guide](https://github.com/sveltia/sveltia-cms/blob/main/src/lib/locales/README.md) for instructions on how to get started.

#### Keyboard Shortcuts

The following keyboard shortcuts are available in the Sveltia CMS UI:

- View the Content Library: `Alt+1`
- View the Asset Library: `Alt+2`
- Search for entries and assets: `Ctrl+F` (Windows/Linux) or `Command+F` (macOS)
- Create a new entry: `Ctrl+E` (Windows/Linux) or `Command+E` (macOS)

Shortcuts are ignored while text is being composed with an input method editor (IME), so pressing Enter or Escape to confirm or cancel a conversion doesn’t trigger them.

On macOS, holding the Option key in a text field types a special character. So `Alt` shortcuts like `Alt+1` don’t work while a text field has focus.

#### Mobile Support

The Sveltia CMS UI is fully responsive and optimized for mobile devices, providing a seamless experience across different screen sizes, including smartphones and tablets.

When a user opens the CMS for the first time on desktop, it shows a notification suggesting that they try it on mobile for the best experience, along with a QR code for passwordless sign-in. The user’s settings are automatically copied when they sign in via the QR code.

If the user dismisses the notification, the mobile login option will still be available in the user menu.

#### Installing as an App

Sveltia CMS is a [progressive web app](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps) (PWA), which means users can [install it](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing) on their device and use it like a native application. Offline support is not available yet, but it will be added in a future release.

The application logo and title can be [customized](https://sveltiacms.app/docs/customization) with the `logo` and `app_title` configuration options. The default title is “Sveltia CMS”.

**CSP Consideration**

If the site uses a strict Content Security Policy (CSP), you may need to add the `manifest-src` directive with the value `blob:` to the CSP header. This allows the CMS to be installed as an app. See the [Setting up Content Security Policy](https://sveltiacms.app/docs/security#setting-up-content-security-policy) section for more details.

#### Developer Mode

Developer Mode can be enabled in the Developer tab of the Settings dialog. When enabled, it provides additional features useful for developers, such as:

- Displays the Help menu in the navigation bar, including a link to the release notes with the current CMS version number.
- Additional debugging information in the browser console.
- The browser’s native context menu.
- The [Configuration Editor](https://sveltiacms.app/docs/ui/config-editor) on the Administration page.

### Accessibility

Sveltia CMS is meant to be usable by everyone who edits content, however they work: with a keyboard, a screen reader, voice control, a touchscreen or a mouse.

We work toward [WCAG 2.2](https://w3c.github.io/wcag/guidelines/22/) Level AA. This is our target, not a claim of conformance: we have conducted an automated self-audit, which can’t find every barrier, and we’ll continue to test and improve the application.

Our [accessibility statement](https://github.com/sveltia/sveltia-cms/blob/main/ACCESSIBILITY.md) covers supported environments, known limitations and how we respond to reports. If you encounter any accessibility issues, please report them by [creating an issue](https://github.com/sveltia/sveltia-cms/issues/new?type=bug) on our GitHub repository or by emailing [hello@sveltia.dev](mailto:hello@sveltia.dev).

#### Keyboard Navigation

- Navigate through UI elements using the Tab, Space, Enter and arrow keys.
- [Keyboard shortcuts](#keyboard-shortcuts) are also available for common actions.
- Mouse interactions, such as drag-and-drop, have keyboard alternatives.
- Our [custom UI component library](https://github.com/sveltia/sveltia-ui) is built with keyboard use in mind.

#### Screen Reader Support

- The UI uses [WAI-ARIA](https://w3c.github.io/aria/) roles and labels to support screen readers like NVDA and VoiceOver.
- Announcements are read out when the user navigates to another page.

#### Rich Text Editor

- The rich text editor is built with [Lexical](https://lexical.dev/), which follows accessibility best practices and includes [Dragon NaturallySpeaking support](https://lexical.dev/docs/packages/lexical-dragon).

#### Visual Design

- We aim for sufficient contrast between foreground text and background colors.
- Links are underlined by default for easy recognition (configurable in the Accessibility tab of the Settings dialog).

#### System Preferences

- The CMS honors the operating system’s [reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion), [reduced transparency](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-transparency) and [increased contrast](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast) settings.

### Supported Browsers

Sveltia CMS works with all modern browsers. It relies on some recent JavaScript features, so the following versions or later are required:

- Chrome and Edge 140
- Firefox 133
- Safari 18.4

An older browser is detected when the CMS loads, and an error message asking the user to update the browser is shown instead of the sign-in page.

There are also a few limitations because Sveltia CMS utilizes some new web technologies:

- The [local workflow](https://sveltiacms.app/docs/workflows/local) requires a Chromium-based browser, including Chrome, Edge and Brave.
- Safari: The [Test backend](https://sveltiacms.app/docs/backends/test) requires version 26 or later; [image optimization](https://sveltiacms.app/docs/media#image-optimization) is slower than in other browsers.
- Firefox Extended Support Release (ESR) and its derivatives, including Tor Browser and Mullvad Browser, are not officially supported, although they may still work.

Make sure to use the latest version of the browser for the best experience.

Source: https://sveltiacms.app/docs/ui

---

## Content Library

Manage entries and files in one place. The Content Library provides a centralized location to organize, search and manage all content efficiently.

![The Content Library showing blog posts in grid view, with sort, filter and group options](https://sveltiacms.app/images/landing/entry-grid-light.webp?2026101612)

### Features

#### Collection List

Displays all [collections](https://sveltiacms.app/docs/collections) with entry counts for quick access. [Singletons](https://sveltiacms.app/docs/collections/singletons) are marked distinctly to differentiate them from regular collections. A collection’s [index file](https://sveltiacms.app/docs/collections/entries/listings#managing-hugo-s-special-index-file) isn’t included in its count, because it stands for the collection’s own page rather than for one of the entries in it.

Customization options include:

- Collection labels can be defined using the `label` option in the collection configuration.
- Collection icons can be set using the [`icon` option](https://sveltiacms.app/docs/collections#icons) in the collection configuration.
- Dividers can be added between collections using the [`divider` option](https://sveltiacms.app/docs/collections#dividers) in the collection configuration.

#### Entry List

To access the Entry List, navigate to the Content Library and select a collection from the Collection List. Entries within a selected collection are displayed in a user-friendly, customizable list.

##### Entry Summaries

To customize the information displayed for each entry in the Entry List, a [summary field](https://sveltiacms.app/docs/collections/entries/listings#summaries) can be defined in the entry collection configuration. This allows highlighting specific fields that are most relevant to the workflow. For file collections, the filename is used as the summary.

##### View Modes

Users can switch between table, list and grid views for better visualization of entries.

The [table view](https://sveltiacms.app/docs/collections/entries/views#table-view), the default on a large screen, shows the values of several fields in columns. Click a column header to sort by it.

The grid view is especially useful when entries have associated images. If no Image field is present, the grid view is not available.

##### Sorting, Filtering and Grouping

Entry collections can be sorted, filtered and grouped based on various criteria to help users find specific entries quickly:

- **Sorting**: by fields such as date created, date modified, title or any custom field defined in the collection.
- **Filtering**: narrows down entries based on specific field values.
- **Grouping**: organizes entries into categories for easier navigation.

See [Entry Views](https://sveltiacms.app/docs/collections/entries/views) for how to configure these options.

##### Associated Assets

Assets stored in a [collection media folder](https://sveltiacms.app/docs/media/internal#collection-level-configuration) are displayed alongside their respective entries for easy identification.

##### Bulk Actions

Users can select multiple entries to delete them at once, streamlining content management tasks.

Entries referencing any of them through a [Relation field](https://sveltiacms.app/docs/fields/relation) are updated in the same commit. The deletion is refused if that would leave one of those fields invalid; see [Cascading Deletions](https://sveltiacms.app/docs/fields/relation#cascading-deletions).

With the [Editorial Workflow](https://sveltiacms.app/docs/workflows/editorial), each selected entry that has been published gets a deletion pull request of its own, and one that has never been published has its pull request closed. See [Deleting Several Entries at Once](https://sveltiacms.app/docs/workflows/editorial#deleting-several-entries-at-once).

#### Content Search

Instant full-text search across all entries and files helps users find content quickly. Search results are ranked by relevance to ensure the most pertinent results come first.

Source: https://sveltiacms.app/docs/ui/content-library

---

## Asset Library

Sveltia CMS’s Asset Library allows users to efficiently manage and organize media files, including images, videos and documents. It serves as a centralized hub for all digital assets, making it easy to upload, categorize and retrieve files as needed.

Files can be stored in the Git repository with the [internal media storage](https://sveltiacms.app/docs/media/internal), or on an [external media storage provider](https://sveltiacms.app/docs/media) such as Amazon S3, Cloudflare R2 or Uploadcare.

![The Asset Library showing a grid of photos and the details of a selected image](https://sveltiacms.app/images/landing/asset-library-light.webp?20261016)

### Features

The Asset Library includes the following features:

#### Folder List

The sidebar displays a list of all folders in the repository’s global media folder, as well as any collection-specific media folders. If any [cloud storage services](https://sveltiacms.app/docs/media) are configured, they are also listed in the sidebar under **External Locations**.

##### Internal Locations

Navigate between the global media folder and collection-specific media folders. This allows organizing assets at both the global level and within individual collections for more granular asset management. Within each of these folders, users can also [browse and manage subfolders](#subfolders).

##### External Locations

Assets in external locations are listed under **External Locations** in the sidebar. This includes any configured cloud storage services, as well as a special location for linked files.

###### Cloud Storage Services

Every [cloud storage service](https://sveltiacms.app/docs/media) configured with the `media_libraries` option is listed under **External Locations** in the sidebar, at `#/assets/-/{service}` — for example `#/assets/-/uploadcare`. Select a service to browse the files stored there, using the same grid or list views, sorting, type filter and Info pane as a repository folder. A search box narrows the list down by filename.

The user is prompted for the service’s secret key or SAS token the first time, just like in the [File](https://sveltiacms.app/docs/fields/file) and [Image](https://sveltiacms.app/docs/fields/image) field picker. The credential is stored in the browser only, and can be changed later under **Settings > Media**.

Files can be uploaded, downloaded, renamed, replaced and deleted directly on the service, subject to what its API allows:

| Service | Upload | Delete | Rename | Replace |
| --- | --- | --- | --- | --- |
| [Amazon S3](https://sveltiacms.app/docs/media/amazon-s3), [Backblaze B2](https://sveltiacms.app/docs/media/backblaze-b2), [Bunny Storage](https://sveltiacms.app/docs/media/bunny-storage), [Cloudflare R2](https://sveltiacms.app/docs/media/cloudflare-r2), [DigitalOcean Spaces](https://sveltiacms.app/docs/media/digitalocean-spaces), [Neon Object Storage](https://sveltiacms.app/docs/media/neon-object-storage), [Scaleway Object Storage](https://sveltiacms.app/docs/media/scaleway-object-storage), [Supabase Storage](https://sveltiacms.app/docs/media/supabase-storage) | Yes | Yes | Yes | Yes |
| [Azure Blob Storage](https://sveltiacms.app/docs/media/azure-blob-storage) | Yes | Yes | Yes | Yes |
| [Uploadcare](https://sveltiacms.app/docs/media/uploadcare) | Yes | Yes | No | No |
| [Cloudinary](https://sveltiacms.app/docs/media/cloudinary) | Cloudinary’s own Media Library widget is opened instead |  |  |  |

The controls for operations a service doesn’t support are hidden. Files can also be [moved](#moving-assets) to another folder on the same service, to another service or to the repository.

Renaming a file on an S3-compatible service or Azure Blob Storage copies it to the new name and then deletes the original. Make sure the bucket’s CORS policy allows the `DELETE` method and all request headers, and that the credential has the delete permission. See the setup instructions of each service for details.

As with repository assets, the entries linking to a renamed file, or to the files in a renamed folder, are updated with the new URLs in one commit, so their links keep working. The Rename dialog says how many entries will be updated. The rename is refused up front if one of those entries is read-only, or if the changes can’t be committed, as is the case for an [Open Authoring](https://sveltiacms.app/docs/workflows/open) contributor. If the entries can’t be saved, the file is renamed back.

Entries linking to a deleted external file are not updated, though, because the file URL is stored as is.

The file list of a large bucket or container is fetched in pages, up to a limit. If the service holds more files than are listed, a notice says that some of them are left out.

**Info**

Files on external services are previewed straight from the service’s URL. So the details view can show a text or Markdown file only if the service allows cross-origin requests.

The Info pane shows the file size, the dimensions and duration of media files, the public URL, the file path on the service and the entries using the file. It doesn’t show the Exif metadata, which can’t be read without downloading the file.

The Copy menu offers the public URL, the file path relative to the configured prefix, the service’s file ID (an object key or a UUID) and the file data.

These files are not included in the global search.

###### Linked Files

The last item under External Locations, **Linked Files** at `#/assets/-/linked`, gathers every file that a [File](https://sveltiacms.app/docs/fields/file) or [Image](https://sveltiacms.app/docs/fields/image) field links to by URL. That could be a picture hosted on another site, a document on a shared drive, or an avatar served by a third-party API. You can see them all in one place and check where each one is used.

The list is built from the entries themselves, so it needs no configuration and stays in sync as entries are saved. A URL used by several entries is listed once.

Files that live in the repository or on a configured cloud storage service have their own locations, so they aren’t listed here, even when an entry stores them as an absolute URL. Images embedded in Markdown or rich text bodies aren’t scanned either.

Since these files are hosted elsewhere, they can only be browsed: there is no upload, rename, replace or delete.

The Info pane shows the kind, the dimensions or duration of a media file, the URL and the entries using the file. The file size isn’t available. The Copy menu offers the URL and, where the host allows cross-origin requests, the file data.

A URL without a file extension, such as an avatar endpoint, is treated as an image when it comes from an Image field.

A long list is easier to go through host by host: choose **Domain** from the **Group** menu in the toolbar to group the files by the domain of their URL. The choice is remembered for this location.

The CMS also checks whether each file can still be loaded. A file that can’t be — because it was deleted, moved or is on a host that is gone — is marked with an **Unavailable** badge, so a broken link stands out. A missing non-media file on a host that doesn’t allow cross-origin requests can’t be detected, though.

#### Subfolders

A repository folder is browsed folder by folder, the way a file manager works. The subfolders of the current folder are listed ahead of its assets, as compact tiles in the grid view or as rows in the list view. Double-click one to open it, or use a single click or tap on a touch screen or a small screen.

A breadcrumb in the toolbar shows the current location and leads back to any parent folder. The browser’s Back button works as well, since each folder has its own URL, such as `#/assets/static/images/2024/summer`.

The **All Assets** location lists every asset at once instead.

Click the empty area of the list, or select a folder with a single click or the keyboard, to see the folder’s path and what it holds in the Info pane.

Folders can be managed like assets:

- **Create** a folder with the **New Folder** button in the toolbar. A Git repository can’t hold an empty folder, so the CMS commits a `.gitkeep` placeholder file to keep it in the repository until something is uploaded to it. The name is sanitized like a filename, and [slugified](https://sveltiacms.app/docs/media#slugification-of-filenames) as well if that option is enabled. It’s rejected if it:
  - contains a slash
  - starts with a dot, which would hide the folder, even if slugification would remove the dot
  - has nothing usable left after sanitization
  - is `admin` or `cms`, the folders the CMS itself is usually served from
  - is already used by another file or folder in the current folder, ignoring case
- **Upload** files into the current folder: both the Upload button and drag and drop save the files there.
- **Rename** a folder from its options menu. The new name follows the same rules as a new folder’s. Every asset in the folder, at any depth, is moved along in the same commit, and the File and Image fields and Markdown images that reference them are updated with the new paths.
- **Delete** a folder and everything in it from its options menu. As with [deleting assets](#asset-management), the entries referencing any of the assets are updated in the same commit, and the confirmation dialog says how many. The deletion is refused if clearing a reference would break a field’s validation rules.

Subfolder browsing applies to any global, collection or [asset collection](https://sveltiacms.app/docs/media/internal#asset-collections) folder with a fixed path.

Some folders don’t have a single tree to walk, so their assets are listed all at once as before:

- a [collection media folder](https://sveltiacms.app/docs/media/internal#collection-level-configuration) whose path contains a template tag such as `{{slug}}`
- an [entry-relative folder](https://sveltiacms.app/docs/media/internal#using-entry-relative-folders)

A collection media folder nested inside the global media folder is its own location in the sidebar, rather than a subfolder of the global one.

When [working with a local repository](https://sveltiacms.app/docs/workflows/local), a folder that is left empty by a move or deletion is removed from the disk. This way, the local checkout matches what a Git commit would leave.

[Open Authoring](https://sveltiacms.app/docs/workflows/open) contributors can browse folders but can’t create, rename or delete them, or move assets, as those changes are committed straight to the branch.

##### Read-Only Folders

The files in a folder the CMS itself may be served from are listed but read-only. That’s a folder named `admin` or `cms`, or named like the folder of the admin page you’re using, located either:

- at the top of the repository
- right below the folder the site is served from: `static` or `public`, or the folder the global `media_folder` and `public_folder` options point to

This protects the CMS itself. With a media folder at the root of the public folder, the CMS’s own admin page and configuration file — `static/admin/index.html` and `static/admin/config.yml`, for example — would otherwise appear as assets. Replacing them would hand the next user’s sign-in to whoever wrote the new page.

A folder with the same name deeper down, like a page bundle at `content/posts/cms`, is a regular folder. Only an `index.html` or `config.yml` file in it (also `.yaml`, `.toml` or `.json`) is protected, as it could still be an admin page.

In a read-only folder:

- The files can’t be replaced, edited, renamed, moved or deleted.
- Nothing can be uploaded to such a folder, and no folder can be created in it.
- The folder itself can’t be renamed or deleted, and a new or renamed folder can’t be called `admin` or `cms`.

The same applies to the picker of the [File](https://sveltiacms.app/docs/fields/file) and [Image](https://sveltiacms.app/docs/fields/image) fields, and to the [Editorial Workflow](https://sveltiacms.app/docs/workflows/editorial#checks-before-publishing). A pull request that changes a file in such a folder as an asset isn’t published from the CMS. Make changes to the admin page in the repository directly.

Deployment configuration files such as `_redirects` aren’t affected, and can still be edited through a file collection; see [Editing Site Deployment Configuration Files](https://sveltiacms.app/docs/how-tos#editing-site-deployment-configuration-files).

##### Folders on External Locations

[Amazon S3](https://sveltiacms.app/docs/media/amazon-s3) and the S3-compatible providers, as well as [Azure Blob Storage](https://sveltiacms.app/docs/media/azure-blob-storage), store files at paths. So they are browsed folder by folder the same way, with the same breadcrumb, Info pane, **New Folder** button and folder menu.

Object storage has no folders of its own. The CMS reads the folders off the file paths, and keeps an empty folder with a zero-byte placeholder object named after the folder with a trailing slash. That’s what the consoles of these services do too.

The services can’t move a file, so renaming a folder copies each file to its new path and deletes the original, one file at a time. Deleting a folder deletes each file in it. The entries link to the files on these services by URL, so once every file has been moved, the entries using them are updated with the new URLs in one commit. If a file can’t be moved or the entries can’t be saved, the files moved so far are moved back.

The search box in the location’s toolbar looks through every folder, listing the matches with their paths.

An uploaded file’s name may already be taken in the folder, or by another file in the same upload, such as `photo.jpg` and `photo.png` both converted to WebP. The file is then given a number suffix like `photo-1.webp`, as in the repository, instead of overwriting the file on the service.

[Uploadcare](https://sveltiacms.app/docs/media/uploadcare) has no folders, and [Cloudinary](https://sveltiacms.app/docs/media/cloudinary) handles them in its own widget, so neither is affected.

#### Asset List

Thumbnails are displayed for image, video and PDF files for easy identification. Users can switch between grid and list views, sort assets by name and filter them by file type.

With a Git backend, you can also sort assets by the author and date of their last commit. When [working with a local repository](https://sveltiacms.app/docs/workflows/local), the CMS doesn’t read the Git history, so you can sort assets by the date each file was last modified on your disk instead.

The modification date comes from your file system, not from Git, so it can differ from the date of the last commit. For example, cloning the repository gives every file the date of the clone, and switching branches does the same for the files that differ between the branches.

Thumbnails of entries are also displayed in both grid and list views, making it easier to navigate and identify the assets needed.

##### Unused Assets

To find the assets no entry uses, open the **Type** menu in the toolbar and check **Not Used in Entries**. It works together with the file type filter, so you can list the unused images only, for example. The option is only offered for repository folders, not for [external locations](#external-locations).

An asset counts as used when an entry refers to it in one of the places the Info pane’s **Used in** list checks:

- in a File or Image field
- as an image or other media embedded in a Markdown or RichText field

Every entry is searched, including the ones in hidden collections.

In a folder with [subfolders](#subfolders), the filter applies to the files in the folder you’re viewing, and the subfolders are still listed. Select **All Assets** in the sidebar to check every file at once.

To clean up the library, select all the listed assets and delete them. The usual [confirmation dialog](#asset-management) opens.

**Warning**

Check the list before you delete anything. A file is listed as unused when the CMS can’t see where it’s used, for example when it’s:

- linked from a Markdown body, e.g. `[Download the PDF](/uploads/guide.pdf)`
- written in a field of another type, such as a String or Hidden field
- used by the site’s templates, stylesheets or scripts
- used only by an [unpublished entry](https://sveltiacms.app/docs/workflows/editorial) waiting in the Editorial Workflow

If the entries can’t be checked, an error appears above the list, and no asset is shown as unused.

#### Asset Upload

Upload multiple assets at once by browsing or dragging and dropping files directly into the library, including files in nested folders. When an entry or asset file is deleted, the empty folder that contains it is also automatically deleted, so there is no need to clean it up manually.

The CMS prevents the same file from being uploaded twice by comparing file hashes and selecting an existing asset instead.

#### Asset Search

Use the search functionality to quickly find specific assets. Assets can also be filtered by name or file type to narrow down results. The search also matches an asset’s [metadata](https://sveltiacms.app/docs/media/internal#asset-metadata), such as the credit, alternative text, description, tags and custom properties. Files on [external locations](#external-locations) are searched with the search box in the location’s own toolbar instead.

#### Asset Details

Preview image, audio, video, text and PDF files directly in the Asset Library. Check the site’s Content Security Policy (CSP) if the preview doesn’t work as expected.

View comprehensive asset details including:

- File size and dimensions
- Commit author and date information, or the modification date of a file in a [local repository](https://sveltiacms.app/docs/workflows/local)
- A list of entries that use the selected asset
- Exif metadata when available, including creation date and GPS coordinates displayed on a map
- [Asset metadata](https://sveltiacms.app/docs/media/internal#asset-metadata) such as the credit, alternative text, license, tags and the [focal point](https://sveltiacms.app/docs/media/internal#image-focal-point) of an image, editable with the **Edit Metadata** button when the `metadata` option is enabled

#### Asset Management

Manage assets with a variety of operations:

- **Rename** existing assets. If the asset is used in any entries, the File and Image fields will be automatically updated with the new file path.
- **Move** one or more selected assets to another folder, in the repository or on a cloud storage service. See [Moving Assets](#moving-assets) below.
- **Replace** existing assets with new versions. The asset’s [metadata](https://sveltiacms.app/docs/media/internal#asset-metadata) is kept, unless you check the box to clear it in the confirmation dialog.
- **Edit** plain text assets, including Markdown, JSON, SVG files and other text-based content using the built-in editor.
- **Copy** the public URL, file path, text data or image data of a selected asset to the clipboard.
- **Download** one or more selected assets at once.
- **Delete** one or more selected assets at once. If an asset is used in any entries, those entries are updated in the same commit so that no reference is left dangling:

  - A File or Image field holding the asset is cleared, or loses that item if it holds several files.
  - An image embedding it in a Markdown or RichText field is removed.

  The confirmation dialog says how many entries will be updated. The deletion is refused, though, if clearing a reference would break a field’s own validation rules:

  - a `required` Image field with nothing left
  - a multi-file field with fewer than `min` files
  - a required body with nothing but the image

  The dialog then lists the entries and fields in the way, so that they can be updated first. To see what an asset is used by before deleting it, check the Info pane’s **Used in** list. To find the assets nothing uses, see [Unused Assets](#unused-assets).

##### Moving Assets

Select one or more assets, then choose **Move** from the Edit Options menu in the toolbar, or from the details view. You can also drag the assets onto a folder or a cloud storage service in the sidebar, or onto a subfolder in the list. Either way, the Move dialog opens, listing the repository folders and the [cloud storage services](#cloud-storage-services) you’ve entered credentials for, each with its subfolders. A folder you dropped the assets on is already selected. The dialog says how many entries use the assets; those entries are updated to point at the new locations, so no link is broken.

Assets can be moved:

- **Between repository folders**, including subfolders. The files and the entries using them are updated in one commit. The move is refused if a file of the same name is already in the destination folder. An asset stored next to an entry, in an [entry-relative folder](https://sveltiacms.app/docs/media/internal#using-entry-relative-folders), can be moved out of it, and the entry’s relative path is replaced with the asset’s new path. Entry-relative folders and folders whose path contains a template tag can’t be destinations, as an asset’s path there depends on the entry.
- **From the repository to a cloud storage service.** The files are uploaded, then deleted from the repository in the same commit that points the entries at their URLs on the service. If the commit fails, the uploaded files are deleted again.
- **From a cloud storage service to the repository.** The files are downloaded and saved to the folder like uploads, along with the updated entries, then deleted from the service. Downloading requires the service to allow cross-origin requests.
- **Between cloud storage services**, or to another folder on the same service. A move within a service uses the service’s own copy-and-delete operation; a move to another service downloads and uploads each file.

A file moved to or within a cloud storage service, or from one to the repository, is given a number suffix like `photo-1.jpg` if its name is already taken in the destination folder, as an upload is.

An asset’s [metadata](https://sveltiacms.app/docs/media/internal#asset-metadata) moves along with it between repository folders. It’s deleted when the asset is moved to a cloud storage service, which has no place to keep it.

The originals are only deleted once the files are in place and the entries have been saved, so a failure along the way never leaves an entry pointing at a missing file. If only deleting the originals from a service fails, the move still counts as done, and a warning says the originals were left behind.

The move is refused if any entry using the assets is read-only. Assets in a [read-only folder](#read-only-folders) can’t be moved, and Open Authoring contributors can’t move assets at all.

**Future Plans**

Image editing capabilities, such as cropping and resizing, may be added in future releases. Advanced DAM features, such as tagging and metadata management, are also planned for future updates.

Source: https://sveltiacms.app/docs/ui/asset-library

---

## Configuration Editor

The Configuration Editor lets you change the CMS configuration file without leaving the CMS. You can edit the global options, add and arrange collections and singletons, build their fields, and save the result back to your repository.

It’s meant for developers setting up a site. With a Git backend, it only appears in [Developer Mode](https://sveltiacms.app/docs/ui#developer-mode), so content editors don’t come across it.

![The Configuration Editor showing the fields of the Posts collection](https://sveltiacms.app/images/landing/config-editor-light.webp?20261205)

### Opening the Editor

Select **Administration** in the toolbar, then **CMS Configuration** in the sidebar. The section is available:

- when you [work with a local repository](https://sveltiacms.app/docs/workflows/local)
- with any backend, once you turn on [Developer Mode](https://sveltiacms.app/docs/ui#developer-mode)

In both cases, the Administration page appears in the toolbar, with or without [Sveltia CMS Additions](https://sveltiacms.app/docs/additions).

### Requirements

The configuration can be edited when it comes from a single YAML, TOML or JSON file in the repository. The section only shows the configuration the CMS has loaded, and says why, if:

- the configuration is passed to the [`CMS.init()` method](https://sveltiacms.app/docs/api/initialization), as a whole or in part
- it’s loaded from [more than one file](https://sveltiacms.app/docs/config-basics#multiple-configuration-files)
- it uses a [private configuration file](https://sveltiacms.app/docs/config-basics#private-configuration)
- you can’t make changes to the repository, e.g. you’re on a locked branch, you’re an [Open Authoring](https://sveltiacms.app/docs/workflows/open) contributor, or you don’t have the admin role in [Sveltia CMS Additions](https://sveltiacms.app/docs/additions/users)

A YAML file that uses [aliases](https://sveltiacms.app/docs/config-basics#anchors-and-aliases), including merge keys, can’t be edited either, because the aliases couldn’t be kept when the file is written back. Edit such a file in a text editor.

### Finding the File

The CMS knows the URL its configuration is served from, e.g. `/admin/config.yml`, but not where that file lives in your repository. The editor looks for it in the [common static folders](https://sveltiacms.app/docs/start#manual-installation), such as `public`, `static` and `docs/public`, and picks the one whose content matches what the site serves.

If the file isn’t found, enter its path relative to the project’s root folder, e.g. `site/static/admin/config.yml`, and select **Open**. The path is remembered once you save the file.

If the file in the repository differs from the configuration the site serves, the editor tells you so and asks you to confirm before editing. With a Git backend, this usually means a change hasn’t been deployed yet. Locally, make sure you’ve opened the right file, not a copy in your build output.

### Editing the Configuration

The editor has three tabs:

- **Global Settings:** the top-level options, such as `site_url`, `media_folder` and `app_title`. Options holding options of their own, like `i18n`, `slug` and `editor`, can be expanded to edit those.
- **Collections:** the collections and singletons. See below.
- **Backend:** the `backend` options. See [Backend Options](#backend-options).

Each option is labeled with its name in the configuration, marked with a red asterisk if it’s required, and has an input that matches its type:

- A text or number input for text and numbers.
- A list to choose from for booleans and options with a fixed set of values. **Default** leaves the option out, so its default applies.
- A multi-line input for a list of strings, one value per line, e.g. the `options` of a Select field.
- A list with more choices for an option that takes more than one kind of value:
  - **Custom** shows a set of options to fill in, e.g. for the `i18n` option of a collection.
  - **Text** shows a text input, e.g. for a template in the `slug` option of a collection.
  - **List** shows a multi-line input, e.g. for the locales in which a field is `required`.

Options the editor can’t show, such as lists of objects, are kept as they are. Edit them in the file.

#### Collections and Singletons

Select **Add** to add an entry collection, a file collection, a singleton or a divider. Except for a divider, you’re asked for a name, a label and the folder or file the content is stored in. A new collection or singleton starts with a Title field.

Drag an item to move it within its list, or use the arrow buttons to move the selected item up or down. The trash button deletes the selected item. Deleting a collection only removes it from the configuration: its content files stay in the repository.

The selected item’s options are in two tabs:

- **Settings:** the collection or singleton options.
- **Fields:** the fields, as a tree. For a file collection, the tab is called **Files** and lists the files, each with its own settings and fields.

#### Fields

The field tree shows each field with its type. Subfields of List and Object fields, and their [variable types](https://sveltiacms.app/docs/fields/list#variable-type), are shown under them.

- **Add Field** adds a field next to the selected one, or at the top level if none is selected.
- **Add Subfield** adds a subfield to the selected List or Object field. For a field with variable types, it reads **Add Variable Type**.
- Drag a field to move it within its list, or use the arrow buttons to move the selected field up or down. A field can’t be dragged into another field.
- The trash button deletes the selected field. Values already entered in it stay in the content files.

Select a field to edit its options. Changing its **Field Type** removes the options the new type doesn’t take and adds those it requires, which you then fill in. Subfields are kept when the new type can have them. The help button next to a built-in type opens its documentation.

### Backend Options

The `backend` options tell the CMS which repository to use and how to sign in. A mistake there can keep everyone from signing in, or send their sign-in to another site. That’s why the options only appear once you select **Edit Backend Options** and confirm. The `name` and `private_config` options can’t be changed here.

With a Git backend, a saved configuration with changed backend options isn’t used until the site serves it, and neither are the other changes saved with it. See [Applying the Changes](#applying-the-changes).

### Saving

Select **Save** to write the file. The configuration is checked the same way the CMS checks it when loading, and isn’t saved while it has errors, which are listed above the tabs.

The file is written in its original format, keeping its style where the editor can tell: the indentation of a JSON file, how the lists of a YAML file are indented, and the line breaks. The top-level options stay in their order, new ones are added after them, and `singletons` and `collections`, usually the longest, always come last.

YAML and TOML files are written out anew, so their comments are lost. The editor asks before saving a file that has any. A `$schema` comment on the first line is kept.

With a Git backend, the change is committed with the message “Update CMS configuration”. The commit always triggers a deployment, even when [`skip_ci`](https://sveltiacms.app/docs/deployments#disabling-automatic-deployments) is enabled. With a local repository, the file is saved to your project folder, and committed if you’ve turned on [Git commits](https://sveltiacms.app/docs/workflows/local#git-commits).

Select **Discard** to throw away your changes.

#### Unsaved Changes

Your changes are kept while you visit other parts of the CMS, and restored when you come back to the section, unless the file has changed in the meantime. They’re only kept until the page is reloaded or closed, and the browser asks before you reload or close a page with unsaved changes.

### Applying the Changes

Once the file is saved, the CMS reloads and uses the new configuration:

- **Local repository:** your development server usually serves the file you’ve just saved, so the CMS uses it right away. If the browser asks, select the project folder again.
- **Git backends:** the site keeps serving the old file until your change is deployed. In the meantime, the CMS uses the saved configuration in your browser only, and a notice says so.

With a Git backend, the browser stops using the saved configuration:

- once the site serves the new file
- if the file is changed some other way in the meantime
- after 24 hours

A saved configuration that changes the backend options isn’t used until it’s deployed, so nothing kept in the browser can point the CMS at another repository or sign-in server. A notice tells you that the changes are waiting.

Source: https://sveltiacms.app/docs/ui/config-editor
