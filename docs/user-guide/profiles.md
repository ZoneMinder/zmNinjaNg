# Profiles

Profiles store connection details for your ZoneMinder servers. You can create multiple profiles to switch between different servers or accounts.

## Adding a Profile

```{figure} ../_static/img/screens/profiles/add.jpg
:align: right
:width: 240px
:alt: The Add New Profile form with an Import from QR Code button, profile name, server URL, username, password, and a self-signed certificate switch

The Add New Profile form
```

1. Open zmNinjaNg, if no profile exists, you'll land on the Profiles screen
2. Tap the **+** button at the top of the Server Connections card
3. Fill in the connection details:

| Field | Description | Example |
|-------|-------------|---------|
| **Profile Name** | A label for this profile | "Home Cameras" |
| **Server URL** | Your ZoneMinder server URL | `https://zm.example.com/zm` |
| **Username** | ZoneMinder login username | `admin` |
| **Password** | ZoneMinder login password | |

4. Tap **Add**. The app verifies the credentials and API access before saving the profile. If that fails, for any reason including a wrong password, a **Save anyway** button appears. It saves the profile with the addresses the app worked out so far, or the ones you typed, and the profile's **Details** then show what doesn't answer

   If the server later refuses a saved password, the app tries it again only every 5 minutes, so a wrong password doesn't flood the server with failed logins. Saving the profile, switching to it, or restarting the app tries again at once. Do that after you fix the password on the server, or the app keeps showing a login error until the 5 minutes are up

   On iOS and Android with **Allow self-signed certificates** on and an https server, the app shows the server's certificate as soon as it finds the API, before it logs in or checks the live stream. If you decline, nothing is saved. If the app can't read the certificate, it stops with an error rather than carry on without one

   An https server with a self-signed certificate fails every check while **Allow self-signed certificates** is off, so setup can't find the API. That error then suggests turning the switch on

:::{tip}
The Server URL should point to the base ZoneMinder web path, typically ending in `/zm`. zmNinjaNg will auto-discover the API endpoint from there.

If you type the address without `https://` or `http://`, the app tries https first and then http. When only http answers, the profile uses http, and a warning after saving says your login is sent unencrypted. Type `https://` in front of the address to make the app use https only.
:::

Discovery also asks the server where its live stream lives (`ZM_PATH_ZMS`), with or without a username and password. It then asks that address for one picture from one of your monitors. If no picture comes back, it tries `<server>/cgi-bin/nph-zms` the same way, and keeps whichever answers first. When neither answers, the app keeps the server's address and shows a warning after saving. When the server didn't report an address (a failed login, or ZoneMinder 1.39.45, which reports it empty) and there's no monitor to ask, the app uses `<server>/cgi-bin/nph-zms` and warns that it's a guess. Editing the profile shows a warning under **Streaming URL** in both cases until you change that field. If live view then stays blank, check the **Streaming URL** in the profile against your server, and see the [Stream path check](settings.md#stream-path-check).

## QR Code Import

When adding a profile, tap the **Import from QR Code** button to populate the form by scanning a QR code that contains profile data. This avoids retyping the URL, username, and password on a new device.

The profile data (including password) is transferred via the QR code. No data is sent over the network during this process.

## Switching Profiles

```{figure} ../_static/img/screens/profiles/list.jpg
:align: right
:width: 240px
:alt: The Profiles screen with one profile card named Demo Server marked Default

The Profiles screen
```

If you have multiple profiles, tap on a profile card to switch to it. The app will reconnect to the selected server.

## Virtual Profile Groups

A virtual profile group is a named set of servers you view together. Switch into a group and the app pulls from every server in it at once instead of a single one.

Once you have two or more profiles that aren't disabled, a **New Virtual Profile Group** button appears at the end of the profile list. Give the group a name and tick the servers it holds; the dialog notes that aggregating several servers can be resource-heavy. A group needs at least one server, and its name has to be free: no other group and no profile can already be using it, since both appear side by side in the profile switcher. Groups can only hold profiles, never other groups. Dropping back below two enabled profiles removes the button, since there is nothing left to combine.

Each group gets its own card at the end of the profile list, showing how many servers it holds. **Details** on the card lists the address of each server the group pulls from. Switch into the group with its **Switch** button, the same as a profile row; edit and delete live in the card's ⋮ menu. A group whose servers are all disabled or deleted offers no Switch at all, since it would land on empty screens; the menu keeps working, which is the only way out of that state. The profile switcher lists groups after the profiles, behind the same two-enabled-profiles rule as the button.

A group aggregates Monitors, Montage, Events (including its montage/grid view), Timeline, Dashboard, and Live Activity. The Monitors and Montage screens show every camera from every server in the group, and each card or tile carries a chip naming the server it came from; Montage caps the total number of live streams it opens at once, so a large combined camera count doesn't try to open every stream from every server simultaneously. A group-by-server toggle at the top of Monitors groups the cards by server instead of one flat list, and Events has the same toggle for its list and its grid. Live Activity has the toggle too and shares its on/off state with Monitors and Montage; the Dashboard's and Timeline's toggles share Events' state, splitting the Dashboard's event widgets by server and marking where each server's rows start on the Timeline. Wherever the app sections by server (Monitors, Montage, Live Activity, both Events views, and the Dashboard's Recent Events and Heatmap widgets), a row of server buttons above the sections jumps to one, and a section's header folds that server away and back; folding a montage section stops its streams. Folds are remembered per device and change no count or filter. Events and Timeline merge the group's history into one list, grid, or canvas, sorted by actual time across servers in different timezones, and each event carries the same server chip. If a server is unreachable while others respond, its data is skipped and an error strip with a retry button appears for it; data from every reachable server still shows. Tapping a monitor or event opens its detail directly, without switching the active profile first, and a push notification for any known server's event opens straight to that event the same way. The notification bell badge and its history sum the group's own unread counts and events. The app also remembers the last page you were on separately for each group and each profile, so switching into a group returns you to wherever you last left it there, not wherever the profile you switched from was showing.

Live Activity aggregates the same way: every member's watched monitors feed the same alarm grid, each tile carrying its server chip. The total number of monitors watched at once across the group is capped, drawn evenly round-robin from each member so one busy server can't crowd the rest out; hitting the cap shows an overflow line reporting how many monitors aren't being watched. The page's poll interval, dwell time, and tile count stay one group-wide setting, same as its other preferences, but which monitors to watch is still a per-server list - the settings dialog's ignore-list section gets its own profile picker while aggregating so you can edit one server's watch list at a time.

Screens that are inherently tied to one server - Logs, Server, Notification settings, and the server-scoped part of Settings - show a profile picker instead: pick which server's data that screen displays, defaulting to the first profile in scope. The AI assistant works the same way: in a group it pins itself to one profile (shown in a banner above the chat, with its own picker to change it), since an answer about "the front door" is meaningless without knowing which server it came from.

Notification Settings adds more than just the picker while aggregating: an overview lists every member's own notification mode and live connection status, since each server keeps its own configuration and there's no shared config to edit. A single notifications setting, named after the group, controls the aggregate connections themselves: **Live** connects every member and shows toasts and sound as they arrive; **Muted** keeps every member connected and keeps the badge and history updating, but suppresses toasts and sound; **Off** doesn't connect any member while aggregating, so nothing updates until you switch it back. In Live or Muted mode, events arriving close together from different servers coalesce into one summary toast instead of one per event, and toast and sound behavior still honors each server's own settings underneath that. On mobile, push notifications are unaffected - Firebase Cloud Messaging already delivers every profile's events regardless of which one is active, so a group doesn't open extra connections there.

Preferences are two-tier: a group has its own settings (grid layout, feed fit, and so on), kept separate from each individual profile's settings. A change made while in a group does not touch any single profile's settings, and vice versa. This covers what you are looking at rather than how a server is reached, so while aggregating, one analysis-frames setting governs every tile no matter which server it came from. Timeouts, ports and other connection settings still belong to each server.

Streaming Mode gets a third option while aggregating. A Streaming Mode row named after the group appears at the top of Settings, above the per-server picker: leave it on **Per server** and each server's tiles keep following that server's own Streaming Mode, or pick **Streaming** or **Snapshot** to impose one choice on every tile in the group. Per server is the default, so switching into a group never changes how anything streams until you ask it to.

Disabling a member profile drops it out of the group for as long as it stays disabled; re-enabling it brings it back. Deleting a profile removes it from every group that held it.

A group can end up with nothing left to combine, if every server in it is disabled. It cannot be switched to in that state, since it would only show you empty screens, and its card says so in place of the server count. The card's ⋮ menu keeps working, so you can add a server back to the group, or remove the group.

Every group keeps its own settings, and nothing is shared between them. Set one group's Streaming Mode to **Streaming** and every other group stays on whatever you left it on. Which servers you can pick from a screen's profile picker follows the group too, since those pickers list the servers in scope.

The notification bell follows the same scope. While a group is current, its badge counts and its history list only the group's own servers; a server outside the group keeps receiving and storing its notifications, but you will not see them until you switch to a profile or group that includes it.

Deleting a group deletes the group and the settings it accumulated. The servers in it are not touched, and the confirmation says so. If you delete the group you are currently using, no profile is selected afterwards, so pick one from the Profiles screen.

## Editing a Profile

```{figure} ../_static/img/screens/profiles/edit.jpg
:align: center
:width: 360px
:alt: The Edit Profile dialog with name, portal, API, and streaming URLs, username, password, and a self-signed certificate switch

The Edit Profile dialog
```

Choose **Edit** from a profile card's ⋮ menu to modify the connection details. You can change the URL, credentials, or display name.

Each profile card keeps its portal, API, and streaming addresses behind
**Details**. They are set once and only matter when something is wrong,
so the card leads with the name, the badges, and the buttons instead.

An icon next to the current profile's name sums up whether its addresses work: a green check circle when the portal, the API and live streaming all answer, an amber warning when some fail, and a red cross when something fails and nothing answers. Other profiles aren't checked until you open their **Details**, since checking a server means logging in to it. Open **Details** to see which address fails. The checks run again each time you open the Profiles screen or a profile's **Details**, so a fix on the server shows up straight away; streaming is checked by asking the server's streaming URL for one frame, so fix a failing **Streaming URL** with **Edit**. A profile with no icon hasn't answered yet, or the check couldn't reach the server.

**Details** on each card and the **Edit** dialog mark the portal, API and streaming addresses the same way: a green check circle when that address answers, a red cross with the status when it fails, and nothing while the check runs or when it can't reach the server. The portal counts as answering when its page loads, the API when it returns the monitor list, and streaming when it returns a frame. In **Edit**, a field's mark disappears as soon as you change it, since the check was for the saved address.

## Disabling a Profile

Choose **Disable** from a profile card's ⋮ menu to switch it off without deleting it. A disabled profile stays listed, greyed out with a **Disabled** badge, but can't be switched to and drops out of every group that holds it, including the count that decides whether a new group can be made at all. Choose **Enable** from the same menu to bring it back.

## Deleting a Profile

Choose **Delete** from a profile card's ⋮ menu. You'll be asked to confirm before the profile is removed. The last remaining profile offers no Delete, since the app would have no server left to talk to.

Deleting a profile also removes what the app kept for it on this device: its settings, dashboard, favorite events, notification settings and notification history. If you delete the profile you are using, the app switches to the first enabled profile left in the list.

**Delete All** lives in the ⋮ menu beside the **+** button, away from the buttons you reach for daily.

## Security

Passwords are encrypted at rest:

- **Web/Desktop**: AES-256-GCM encryption with PBKDF2 key derivation (100,000 iterations)
- **Android**: Hardware-backed encryption via Android Keystore
- **iOS**: Keychain storage

Passwords are never stored in plaintext.

## Troubleshooting

**"Connection failed"**
- Verify the Portal URL is correct and accessible from your device
- Check that ZoneMinder API is enabled (`OPT_USE_API = 1` in ZoneMinder options)
- If using a self-signed certificate, enable **Allow self-signed certificates** in Settings > Network (or toggle it when adding the profile)
- On Android, if only the LAN address fails while a remote URL works, the device may be withholding local network permission, see {doc}`faq`

**"Authentication failed"**
- Verify username and password
- Check that the user has API access permissions in ZoneMinder
