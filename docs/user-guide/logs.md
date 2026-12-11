# Logs

The Logs page (sidebar → **Logs**) shows entries emitted by the app for debugging and support. Entries are filtered by your global log level and any per-component overrides, and each one is also saved on the device so logs survive app restarts.

## Where logs are saved

The app keeps its log in the browser storage of its own webview (an IndexedDB database named `zmninja-ng-logs`), the same way on desktop, iOS, Android, and web. It isn't a file you can open from a file manager. To get the entries out, use **Save** on desktop and web, or **Share** on iOS and Android.

Every profile on the device writes to the same log. **Saved log entries** in Settings > General sets how many entries it keeps: 100,000 by default, anywhere from 1,000 to 1,000,000. Past that number the oldest entries are deleted a second or so after new ones are written. Lowering the setting deletes the extra entries the same way.

If the database can't be opened (a private browsing window, for example, or storage that is full), nothing is saved. The page then lists only the entries from this session and the status line says so.

On iOS and Android, versions before this one kept the log in a file named `zmninja-ng.log`. The first time the new version starts, it copies that file's entries into the database and then deletes the file. If the copy fails, the file stays and the app tries again on the next start.

## Buttons on the Logs page

```{figure} ../_static/img/screens/logs/page.jpg
:align: right
:width: 240px
:alt: The Logs page with the App and ZM tabs, level picker, component filter, Range, Save and Clear buttons, the saved-entry count, and log entries

The Logs page
```

- **Share** (iOS / Android): writes the entries as text to a `.log` file and opens the system share sheet. Pick AirDrop, email, Slack, etc., and the recipient gets the file as an attachment.
- **Save** (desktop and web): downloads the entries as a text file.
- **Clear**: prompts for confirmation, then deletes every saved entry and empties the list.

On the **App** tab, Save and Share include every saved entry in the date range, or every saved entry when no range is set, not only the ones listed on screen. The level and component filters apply to the export the same way they apply to the list. On the **ZM** tab they export the lines listed.

A status line below the action row shows how many entries are saved and the cap (e.g. *4,237 of 100,000 entries*). The count is taken when the page opens and after Clear.

## The list and Load more

With no range set, the **App** tab lists the newest 1,000 entries and adds new ones as they're logged. When there are more saved entries than that, **Load more** at the bottom of the list adds older entries, 500 at a time. After the first Load more the list stops adding new entries until you leave the page or change the range.

## Filtering and log levels

```{figure} ../_static/img/screens/logs/components.jpg
:align: right
:width: 240px
:alt: The Logs page with the component filter open, listing All and each component with a checkbox

The component filter in the Logs toolbar
```

The saved log holds the same entries as the Logs view, so anything filtered out by your level or component settings is not saved either. Three settings decide what gets recorded. All three are under **Settings > General**:

- **Log level** (DEBUG, INFO, WARN, ERROR) sets the global level, the floor for every logger. Changing it also clears any per-component levels, so every component follows the new level until you set one again. The **Level** picker in this page's toolbar is the same setting and clears component levels the same way.
- **Component Logs** gives one component its own level (DEBUG, INFO, WARN, ERROR, or NONE). **Reset** puts every component back on the global level.
- **Disable Log Redaction** turns off the scrubbing described in [What gets redacted](#what-gets-redacted).

The component multi-select in the toolbar only narrows which entries are *displayed*. It does not change what is recorded.

Lowering the level (e.g. to DEBUG for a specific component) saves more entries; raising it saves fewer.

The level belongs to what is selected in the app, like the other rows in General (see {doc}`settings`). With one profile selected it saves to that profile. With a Virtual Profile Group selected it saves to the group and leaves each server's own value alone. In a group this page also shows a **Profile** picker. That picker chooses which server's ZoneMinder logs the **ZM** tab shows. It has no effect on the level.

## Date and time range

On the **App** tab, the **Range** button in the toolbar opens a start and end date-time, the same quick ranges the Events filter offers (Today, the past 4 hours, and so on), and a **Clear** button. A range searches every saved entry, not only what's loaded since the page opened, and lists the newest 500 matches. **Load more** adds the next 500. If the log can't be saved on this device, a range searches the entries from this session. If nothing matches, the page tells you the date of the oldest saved entry, so you can tell whether the entries you want have already been deleted to stay under the cap. Leave one end empty for an open-ended range. The button is highlighted while a range is set, and the range is forgotten when you leave the page. If the start is after the end, the page lists nothing and says so. Times are in your device's local time.

The **ZM** tab has no range, because ZoneMinder's logs API can't filter by time. It shows the newest 100 lines. Tap **Load more** at the bottom of the list to add the next 100 older ones.

## What gets redacted

Unless you turn on **Disable Log Redaction** in Settings > General, entries are scrubbed before they are displayed, saved, or shared:

- Passwords, tokens, API keys, session cookies, and `Authorization` headers are replaced by placeholders. Tokens keep their first few characters so two log lines can still be matched up; passwords are removed outright.
- Credentials embedded in a URL (`rtsp://user:password@camera/stream`) lose the password, whatever the scheme. This is the form a camera password takes in a monitor's source path, and the form ZoneMinder itself writes into its logs when it starts a capture.
- Hostnames are shortened to their first six characters.

This applies to the **ZM** tab as well, which shows ZoneMinder's own logs rather than the app's. Those lines are redacted on the way in, so what you save or share carries the same protection.

Redaction is a safety net for logs you share, not a security boundary. Anything the app can display, the ZoneMinder API already handed to your account.

## Live console output

The Logs page mirrors what the in-app console shows. If you want to watch raw console output as it streams (including stack traces and source-mapped errors that don't make it into the structured logger), open the developer console, see [How do I open the developer console on the desktop app?](faq.md#how-do-i-open-the-developer-console-on-the-desktop-app) in the FAQ.

## Sharing logs for support

Recommended flow:

1. Reproduce the issue.
2. Open the **Logs** page.
3. **iOS / Android:** tap **Share** → choose your share target → attach the resulting `zmninja-ng-*.log` file to your bug report.
4. **Desktop and web:** tap **Save** and attach the downloaded text file. Set a range first if you only want the entries around the problem.
5. (Optional) **Clear** the logs after submitting if you'd like a clean slate before the next reproduction.
