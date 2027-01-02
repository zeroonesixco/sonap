# sonap

**[Install sonap](https://raw.githubusercontent.com/zeroonesixco/sonap/main/sonap.user.js)**

![The PAN-OS device setup page in dark mode, with a red PRODUCTION tab at the top and the sonap panel open](docs/internal.png)

## Full Disclosure

I am using Claude Code to build this with me because as I have exhausted what I can do.  

## Why

We kept getting blinded by the yellow Strata login screen, and the admin pages behind it dont have a dark mode at all. I wanted something fun that makes managing a firewall enjoyable without the eye strain, and that's also more accessible for people with visual impairments.

So this is a userscript. One file, no build step, no dependencies. It changes how the web UI looks in your browser, with optional keys for getting around it, optional charts for the dashboard and the ACC, and a shortcut from a rule to the ACC, and nothing on the firewall itself.

## Tested

Tested with Violentmonkey and Tampermonkey.

## Install

1. Get [Violentmonkey](https://violentmonkey.github.io/) (recommended) or [Tampermonkey](https://www.tampermonkey.net/).
2. Click the install link above and confirm.
3. Open your firewall's login page and look for the ◐ button in the bottom right corner.

If the link shows you a page of code instead of an install screen, copy this address:

```
https://raw.githubusercontent.com/zeroonesixco/sonap/main/sonap.user.js
```

Then paste it in by hand:

- **Violentmonkey:** open the dashboard, click **+**, then **Install from URL**.
- **Tampermonkey:** open the dashboard, go to the **Utilities** tab, paste it under **Import from URL** and click **Install**.

If you get "Invalid script!", you probably copied the address of the GitHub page. The right one starts with `raw.githubusercontent.com`.

In Chrome, Tampermonkey won't run any scripts until you allow it. Go to `chrome://extensions`, open Tampermonkey's **Details** and turn on **Allow User Scripts**. Older versions of Chrome use the **Developer mode** switch instead.

## Using it

The ◐ button opens the settings panel. What's in it depends on where you are.

**On the login page:**

![Login page in the Green CRT theme, with the ◐ button, Environment and Preset marked 1 to 3](docs/login_first_step.png)

1. Open the panel.
2. Give the firewall a friendly name and an environment. Production gets a red ribbon across the top, so you know which box you're about to log in to.
3. Pick a preset, or change the colors yourself. The contrast checker under the colors shows the WCAG ratio, and offers a Fix button if the text gets hard to read.

![The same login page with the Logo and Login banner sections open, marked 1 and 2](docs/login_second_step.png)

1. Swap the logo for a built-in one, some text, or your own image.
2. Recolor the login banner, or have it type itself out like an old terminal. Click the banner to skip ahead.

**After login:** the panel has dark mode (auto, dark or light), intensity, the environment stripe, and status symbols. Alt+Shift+N (Option+Shift+N on a Mac) flips between dark and light.

**Navigation keys** are off until you turn them on under Keyboard in the panel. Press `g`, then:

- `d` Dashboard
- `a` ACC
- `t` Traffic logs
- `h` Threat logs
- `p` Policies
- `o` Objects
- `n` Network
- `v` Device

`?` shows the list. The keys only move between pages, and they do nothing while you're typing or have a dialog open.

### Turning on the charts

![The Charts section of the sonap panel, with Dashboard Charts and ACC Charts ticked and an empty Tap zone box](docs/charts-options.png)

Open the panel with the ◐ button and expand **Charts**. **Dashboard Charts** and **ACC Charts** are separate, and both are off by default. Hover over or click a **?** to see what a setting does. Turning one off brings the stock view back right away, no reload needed.

### Dashboard Charts

![Top Applications and Top High Risk Applications as ranked bars in dark mode, each app with its risk number and total bytes](docs/dashboard.png)

**Dashboard Charts** replace the treemaps in the Top Applications and Top High Risk Applications widgets. Each widget gets a switch, and it remembers what you picked:

- **Bars** ranks the top 10 apps by bytes, sessions or threats.
- **Map** plots every app by sessions and bytes, with its risk number in the dot. Both scales are logarithmic.
- **Stock** is the original treemap.

Click an app, or Tab to it and press Enter, to open its traffic log for the last hour. A `?` instead of a risk number means PAN-OS couldn't identify the app.

If a firewall has a tap zone that logs sessions twice, put its name in **Tap zone** and those searches leave it out. The chart totals still include the tap traffic.

### ACC Charts

![The ACC Network Activity tab on one page in dark mode, filtered to one source address, with a bytes timeline above cards for sources, apps, destinations, rules and URLs](docs/acc.png)

**ACC Charts** puts every card on the current ACC tab on one page, with a **Charts / Stock** switch next to the tabs.

- Click a row to add it as an ACC filter. Click it again, or its chip at the top, to remove it. These are the ACC's own global filters, so they show in the stock view too.
- The metric buttons sort the rows PAN-OS loaded. Which 10 rows it loads depends on the metric picked in the stock view.
- A card says so when the filters made no difference to it. Content Activity ignores threat and URL filters, for example.
- **View logs** opens the matching log with the same filters and time range. If something can't be carried over, like a custom time range or a name with quotes in it, it tells you what was left out.

### Building a policy from the ACC

Filter the ACC to an app, then click **Build policy** next to **View logs**. It turns what the ACC shows into `set` commands for a security rule, which you copy or download and paste in `configure` mode yourself. sonap sends nothing to the firewall.

- Type the zones in. The ACC cards don't show them.
- Source starts as the addresses seen, and destination as any, so the App-ID does the restricting. You can switch either to addresses, regions or any.
- The apps in your ACC filter are ticked. Tick **Any** instead to match every application.
- The rule starts out disabled, and goes to the bottom unless you pick a position.
- The ACC only shows the top rows, so a list can be incomplete. The dialog doesn't point this out. It does say which ACC filters didn't fit in the rule.
- If the rule name is already taken, the commands add to that rule. sonap can't check, so pick a new name.
- The commands are for single-vsys firewalls, not multi-vsys or Panorama.

**Download data** saves the cards as a CSV. Both files can have internal addresses and usernames in them, so be careful where you put them.

### View in ACC

In the Security rules, the dropdown on a source, destination or application has a **View in ACC** item. It opens the ACC filtered to that one object, and replaces any filters the ACC already had.

- It's on by default. The switch is under **Policies** in the panel.
- It works on IP addresses, address objects and single applications. It's grayed out for any, groups, regions and external lists.
- It waits for the ACC's cards to load before adding the filter, so it takes a few seconds.

### What's saved where

Name, environment and tap zone are saved per firewall. The theme, logo and chart settings are shared by all of them.

## Themes

Classic is the stock page. The last one is a custom theme, to show how far you can take it. Good taste is not enforced.

| | |
|:---:|:---:|
| ![Stock yellow login page](docs/classic.png)<br>Classic | ![Dark blue-grey login page with a blue accent](docs/midnight.png)<br>Midnight |
| ![Dark grey login page with an orange accent](docs/graphite.png)<br>Graphite | ![Slate login page with a pale blue accent](docs/nord.png)<br>Nord |
| ![Dark teal login page with a gold accent](docs/solarized.png)<br>Solarized | ![See-through login box on a purple gradient](docs/frosted_glass.png)<br>Frosted Glass |
| ![Amber terminal text with scanlines on black](docs/amber_crt.png)<br>Amber CRT | ![Green terminal text with scanlines on black](docs/green_crt.png)<br>Green CRT |
| ![White login box on a pale grey gradient](docs/daylight.png)<br>Daylight | ![Bright cyan login box on a blue to red gradient](docs/custom_with_gradient.png)<br>Custom |

## Features

- Dark mode for the main UI, the XML API browser (`/api`) and the REST API docs (`/restapi-doc/`). It follows your OS setting unless you tell it otherwise.
- Login and logout presets: Midnight, Graphite, Nord, Solarized, Frosted Glass, Amber CRT, Green CRT and Daylight. Classic leaves the page alone.
- The stock logo stays by default. Every preset except Daylight and Classic shows it in monochrome, and Logo > Style > Original brings the colors back.
- Built-in logos: Zero One Six, Hackedy Hack, and Any Any Any, for the rule nobody admits to writing.
- ✓ ✕ ▲ ○ next to status icons, so you don't have to tell red from green.
- The typewriter effect stays off if your system asks for reduced motion, and screen readers get the whole banner right away.
- Optional keyboard navigation, like `g` then `t` for traffic logs.
- Optional bar and scatter charts in place of the dashboard's application treemaps.
- Optional one-page charts for the ACC, with click to filter and a jump to the logs.
- Security rule commands built from what the ACC shows.
- View in ACC on the objects in Security rules.
- Theme export and import, under Share.

## Security and privacy

This runs inside firewall admin sessions, so you should be picky about it. It's one readable file. Go read it.

Settings live in your userscript manager's storage: theme, logo, the hostnames of firewalls you've opened, their names, environments and tap zones, which chart views you picked, and any site where you turned sonap off. If that storage isn't available it falls back to the site's `localStorage`. It doesn't read what you type into the login form, and there's no telemetry.

The script runs apart from the page's own JavaScript. Dashboard Charts, ACC Charts and View in ACC need things only the page can reach, so while any of them is on, sonap adds one small function to the page (`pageBridge` in the code). View in ACC is on by default, so the function is there unless you turn it off. It reads the numbers the page already loaded, and adds the View in ACC item to the rule dropdowns. When you click, it uses the page's own controls: it types a search into a log's search box, adds or removes ACC filters, or puts a card's metric back after a filter changed it. PAN-OS then runs its usual queries. The function makes no API calls of its own and changes no configuration. It never gets your sonap settings, except that a tap zone name is part of the search you clicked. With all three off, it's never added.

sonap itself only uses the network when you click "Fetch and save" for a logo URL. It downloads the image once and keeps a local copy, so the login page never loads it from the web. Upload a file instead and there's no request at all. Your userscript manager also checks this repo for updates.

Firewalls live at whatever address you gave them, so the script can't know yours up front. It does nothing until the page looks like PAN-OS, based on at least two separate signs. To narrow it, open the script's settings in your userscript manager, turn off the original match rules and add your own, like `https://10.0.0.1/*`. Do it in settings rather than in the code, because an update can overwrite code edits.

A hostile site could imitate the PAN-OS login page well enough to make sonap appear, and it could then see your theme and logo. It can't click the panel's buttons with a script, and your firewall list is never put on the page. Narrowing the match rules closes this off entirely.

By default exports leave out your firewalls. Tick "Include firewalls" and the export has your hostnames, names, environments and tap zones in it, so be careful where you paste it.

Whatever lands on `main` with a higher version number ends up in your browser. If you'd rather review changes first, turn off updates for sonap in your userscript manager and update by hand.

To turn sonap off for one site, use "Disable on (host)" in the userscript manager's menu.

## Known limits

- Status symbols only attach to small image-based icons with a recognizable filename, like `interface_up.png`. Status shown any other way doesn't get one.
- PAN-OS pages vary a bit between boxes. Even the login stylesheet path moves around. If yours occassionally looks wrong, [open an issue](https://github.com/zeroonesixco/sonap/issues) with the PAN-OS version, and blank out hostnames in any screenshots.
- Tested on PAN-OS 11.2 and 12.1. Other versions may look a bit off, or put pages at addresses the navigation keys don't expect.
- The dashboard charts find their widgets by English title. In another language you keep the stock treemaps.
- ACC Charts also looks for English tab names, to place its switch and to pick the right log.
- If a page's security policy or a PAN-OS change gets in the way of the charts, you keep the stock view and the Charts section says why.
- Run one copy of sonap per browser. Two copies, like one in each userscript manager, get in each other's way.
- Dark Reader (or others) and sonap will both try to restyle the page. If the colors look off, or the Classic login page isn't its usual yellow, turn Dark Reader off for each firewall's address.


## License

The code is [MIT](LICENSE). The Zero One Six, Zero One Six Security, LLC names and logo are not covered by that license.

## Disclaimer

Unofficial. sonap is not affiliated with or endorsed by Palo Alto Networks. PAN-OS, Strata and other trademarks belong to their owners.
