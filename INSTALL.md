# Installing Codex Archives

*[Version française](INSTALLER.md)*

Five minutes, nothing to install. You need Windows 10 or 11 and about 3 GB of free space.

## 1. Download

Open the [download page](../../releases/latest) and click the file that ends in `-windows.zip` (about 1 GB). The other files are for automatic updates: you don't need them.

![The file to download](captures/tuto-download.png)

## 2. Extract

In your Downloads folder, right-click the zip, then **Extract All…**, then **Extract**.

- Put the folder somewhere that is yours, for example in Documents or on your desktop. Not in `Program Files`: updates could not be installed there.
- Don't run the program from inside the zip without extracting it: it would not work.

## 3. Run

In the extracted folder, double-click `CodexArchives.exe`.

Windows will probably show a blue window, **“Windows protected your PC”**. This is because the program has no paid signature. Click **More info**, then **Run anyway**. Windows only asks once.

The program opens. You can make a shortcut: right-click `CodexArchives.exe`, then **Send to**, then **Desktop (create shortcut)**.

![Codex Archives on first launch](captures/tuto-launch-en.png)

The program opens in French on a French Windows and in English everywhere else. To change it, click **FR** or **EN** at the top right.

## 4. That's it: updates are automatic

You never need to come back to the download page. When a new version is out, the program downloads it by itself at launch and installs it the next time you open it. Your notes are kept.

You can see this in **Settings**, under **Updates**.

![The Updates setting](captures/tuto-updates-en.png)

## A problem?

- **“Some Codex Archives files are damaged or missing”**: the zip was not extracted fully. Delete the folder and extract it again.
- **Nothing happens on double-click**: check that you opened the extracted folder, not the zip.
- To check the download, compare the SHA-256 hash shown on the download page with the one of your file. In PowerShell, in your Downloads folder: `Get-FileHash .\Codex-Archives-*-windows.zip`
