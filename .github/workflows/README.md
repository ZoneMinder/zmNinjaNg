# GitHub Actions Build Workflows

This directory contains automated build workflows for zmNinjaNg across multiple platforms.

## Available Workflows

### Individual Platform Builds

Each platform has its own dedicated workflow that can be triggered manually or on git tags:

- **`build-android.yml`** — Builds Android APK and AAB
- **`build-macos.yml`** — Builds the macOS Electron DMG
- **`build-linux-amd64.yml`**, **`build-linux-arm64.yml`** — Builds Linux Electron AppImage, DEB, and RPM
- **`build-windows.yml`** — Builds the Windows Electron installer (.exe)

### Combined Build Workflow

- **`build-all.yml`** — Builds multiple platforms in parallel (configurable)

## How to Trigger Builds

### Recommended: Using the Release Script

The easiest way to create a release is using the automated release script:

```bash
# From the project root
./scripts/make_release.sh
```

This script will:
1. Check that `ci.yml` passed on the commit it starts from, and verify all changes are committed and pushed
2. Read the version from `app/package.json`
3. Create a git tag in the format `zmNinjaNg-{version}`
4. Push the tag to trigger all build workflows
5. Create a GitHub Release with build artifacts
6. Offer to upload the mobile builds to the App Store and Google Play

The store uploads are optional and land as drafts; releasing them stays a
manual step in App Store Connect and the Play Console. See the
[iOS](../../docs/building/IOS.rst) and [Android](../../docs/building/ANDROID.rst)
build guides.

**Safety Checks**: The script performs validation before creating a release:
- Fails unless `ci.yml` finished green on the starting commit (read with `gh run list --commit`)
- Fails if there are uncommitted changes
- Fails if there are unpushed commits
- Asks for confirmation before proceeding

**Handling Existing Tags**: If a tag already exists, the script will ask if you want to move it to the current commit. This is useful when you need to rebuild a release with fixes.

### Manual Trigger (Workflow Dispatch)

1. Go to **Actions** tab in GitHub
2. Select the workflow you want to run
3. Click **Run workflow**
4. Enter the version number (e.g., `1.0.0`)
5. For `build-all.yml`, optionally specify platforms (default: all)

### Manual Tag Push (Alternative)

```bash
# Tag format must be: zmNinjaNg-{version}
git tag zmNinjaNg-1.0.0
git push origin zmNinjaNg-1.0.0
```

To move an existing tag to a new commit:

```bash
git tag -d zmNinjaNg-1.0.0
git push origin --delete zmNinjaNg-1.0.0

git tag zmNinjaNg-1.0.0
git push origin zmNinjaNg-1.0.0 --force
```

This will:
- Trigger all individual platform workflows
- Create a GitHub Release with build artifacts attached

## Build Artifacts

After a successful build, artifacts are available for download:

### Android
- `zmNinjaNg-{version}-android.apk` - APK signed with the upload key, for sideloading
- `zmNinjaNg-{version}-android.aab` - signed App Bundle for Google Play
- `zmNinjaNg-{version}-android-mapping.txt` - R8 mapping for reading crash stacks

### macOS
- `zmNinjaNg-{version}-b{build}-macos-aarch64.dmg` - Electron DMG, signed and notarized

### Linux
- `zmNinjaNg-{version}-b{build}-linux-{arch}.AppImage` - AppImage
- `zmNinjaNg-{version}-b{build}-linux-{arch}.deb` - Debian package
- `zmNinjaNg-{version}-b{build}-linux-{arch}.rpm` - RPM package

### Windows
- `zmNinjaNg-{version}-b{build}-windows-x64-setup.exe` - Electron NSIS installer, unsigned

## Customizing Release Notes

Release notes are automatically generated from commit messages, but you can add custom content:

1. Edit `_RELEASE_NOTE_INSERT.md` in the `.github/workflows/` directory
2. Add installation instructions, warnings, or any other information
3. Commit and push the changes
4. The next release will include your custom notes at the top

The file uses Markdown format and will appear above the auto-generated commit history.

## Build Requirements

### Required: GitHub Actions Permissions

For automated releases to work, you must enable write permissions:

1. Go to repository **Settings** → **Actions** → **General**
2. Scroll to **Workflow permissions**
3. Select **"Read and write permissions"**
4. Click **Save**

Without this, you'll get 403 errors when trying to create releases.

### Android
`build-android.yml` builds a signed release APK and AAB, and needs the keystore secrets. See [CI/CD in the Android build guide](../../docs/building/ANDROID.rst) for the secrets and how to make them, and for Firebase setup.

### Desktop Platforms (macOS, Linux, Windows)
- Uses Electron + electron-builder; edit `app/electron-builder.json` and `app/electron/` to change the build
- `build-macos.yml` signs and notarizes the DMG with these secrets: `APPLE_CERTIFICATE` (base64 .p12), `APPLE_CERTIFICATE_PASSWORD`, `APPLE_ID`, `APPLE_PASSWORD` (app-specific password) and `APPLE_TEAM_ID`
- Linux and Windows builds are unsigned
- For local builds and macOS signing on your own machine, see the [building guide](../../docs/building/index.rst)
