# Changelog

## 1.4.0

- View in ACC: a new item in the dropdown on a source, destination or application in the Security rules. It opens the ACC filtered to that object, in place of any filters already there. On by default, with a switch under Policies in the panel.
- It works on IP addresses, address objects and single applications. The item is grayed out on groups, regions, external lists and any.
- Because this is on by default, sonap now adds its page code on every firewall's main UI. Turn off View in ACC and both chart settings to keep it out.

## 1.3.1

- Build policy: Applications has an Any choice next to the apps the ACC shows.

## 1.3.0

- Build policy, on the ACC Charts page: turns the filtered ACC into `set` commands for a security rule, to copy or download. Single-vsys firewalls only. It changes nothing on the firewall itself.
- The same dialog can save what the ACC showed as a CSV file.

## 1.2.1

- Fixed: rows in the Charts section could break onto two lines. This happened when an older copy of sonap ran on the same page and replaced the newer copy's styles.
- If two copies are installed, the second one now stays off and says so in the browser console. Copies older than 1.2.1 can't do this, so remove those yourself.

## 1.2.0

- ACC Charts: every card on the current ACC tab on one page, with a traffic timeline. Off by default.
- Click a row to add or remove an ACC filter, and View logs to open the matching log with the same filters.
- A log search now says what it had to leave out, and which log page it found if it wasn't the expected one.
- "Modern dashboard charts" is now called Dashboard Charts. Help text in the Charts section moved behind a ? next to each setting.

## 1.1.1

- Fixed: the dashboard charts never showed up, because sonap looked for the widget title in the wrong place.
- The Charts section now says so when the dashboard has treemaps but sonap doesn't recognize any of them.

## 1.1.0

- Dashboard Widgets!
- Using Claude in Chrome extension, I used it to determine that use of ExtJS 3.2 and specifically,the Ext.ComponentMgr that lists every live componet and we take that data and make it more useful on the dashboard. Effectively trying to get away from 2010 technology if we can help it.  The data comes from JIT. 
- Modern dashboard charts: bars or a scatter map in place of the treemaps in Top Applications and Top High Risk Applications. Click an app to open its traffic log. Off by default.
- Optional tap zone per firewall, left out of those log searches.
- Asks for one new permission, `GM_addElement`, as a fallback for loading the chart code. See [Security and privacy](README.md#security-and-privacy).
- Fixed: clicks on the settings panel could reach the page underneath.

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
