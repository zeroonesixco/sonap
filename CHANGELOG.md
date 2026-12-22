# Changelog

## 1.0.0

First public release. Changes from the private 0.9.0 build:

- Renamed to sonap. Your userscript manager will probably treat it as a new script, so see [Upgrading](README.md#upgrading-from-a-pre-release-build).
- The settings panel only responds to real clicks and typing. Page scripts can't operate it.
- Export leaves out your firewall list unless you tick "Include firewalls". With it ticked, the export goes to the clipboard only.
- The saved logo URL is no longer filled back into the panel.
- Imported and stored settings are validated field by field. Bad values fall back to defaults.
- The dark mode shortcut is now Alt+Shift+N instead of Alt+Shift+D, which Dark Reader uses. It works on Macs too.
- Dark mode now covers the XML API browser and the REST API docs. Opening them no longer makes sonap forget the firewall.
- Fixed: sonap could skip a page, or only half style it, if it started after the page had finished loading.
- Optional navigation keys: `g` then a letter. Off by default.
- The script asks to run isolated from the page's own JavaScript.
