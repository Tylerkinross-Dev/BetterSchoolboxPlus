<h3 align="center">
	<img src="assets/logo.png" width="100" alt="Logo"/><br/>
	<img src="https://raw.githubusercontent.com/catppuccin/catppuccin/main/assets/misc/transparent.png" height="30" width="0px"/>
	Better Schoolbox+
	<img src="https://raw.githubusercontent.com/catppuccin/catppuccin/main/assets/misc/transparent.png" height="30" width="0px"/>
</h3>

<h6 align="center">
  <a href="https://tylerkinross.dev">Website</a>
  ·
  <a href="https://github.com/Tylerkinross-Dev/BetterSchoolboxPlus">Extension</a>
</h6>

<p align="center">
  <a href="https://github.com/Tylerkinross-Dev/BetterSchoolboxPlus/stargazers"><img src="https://img.shields.io/github/stars/Tylerkinross-Dev/BetterSchoolboxPlus?colorA=2a2a2a&colorB=a6e3a1&style=for-the-badge&logo=github&logoColor=e0e0e0"></a>
  <a href="https://github.com/Tylerkinross-Dev/BetterSchoolboxPlus/issues"><img src="https://img.shields.io/github/issues/Tylerkinross-Dev/BetterSchoolboxPlus?colorA=2a2a2a&colorB=fab387&style=for-the-badge&logo=github&logoColor=e0e0e0"></a>
  <a href="LICENSE.md"><img src="https://img.shields.io/badge/license-GPL--3.0-a6e3a1?colorA=2a2a2a&style=for-the-badge"></a>
</p>

<p align="center">
	<img src="assets/previews/before-after.png"/>
</p>

<p align="center">
  Better Schoolbox+ is a free and open source extension that restyles <a href="https://schoolbox.education/">Schoolbox</a> your way!
</p>

## Previews

<details>
<summary>🎨 Themes</summary>
<img src="assets/previews/themes.png"/>
</details>
<details>
<summary>🖌️ Style picker</summary>
<img src="assets/previews/style-picker.png"/>
</details>
<details>
<summary>⚙️ Popup</summary>
<img src="assets/previews/popup.png"/>
</details>

## Features

- **Schoolbox detection:** works on any school's Schoolbox automatically.
- **Main switch:** one lever to flip between your look and normal Schoolbox.
- **Themes:** grey themes (Light Grey, Grey, Charcoal, Black) plus the Catppuccin pastels, with a choice of highlight colour.
- **Layout templates:** Frosted glass, Gradient bars, Soft cards or Outline.
- **Style picker:** click any part of Schoolbox and restyle it everywhere it appears.
- **Backgrounds:** your own picture or a gentle animation.
- **Layout controls:** hide, rename and reorder the top tabs, and fold sections of the left menu.
- **Profiles:** save different setups and switch with one tap.
- **Teacher content respected:** tables and coloured boxes teachers make keep their colours.

The school logo (top left) and your profile photo (top right) are left alone unless you choose to change them.

## Usage

Better Schoolbox+ is available on the Chrome Web Store.

### Manually

```bash
git clone https://github.com/Tylerkinross-Dev/BetterSchoolboxPlus.git
cd BetterSchoolboxPlus
bun install
```

#### Chrome

1. Run `bun run build`.
2. Open the Extensions page by navigating to `chrome://extensions`.
3. Enable Developer Mode by flipping the toggle switch labelled **Developer mode**.
4. Click the **Load unpacked** button and select the `dist/chrome-mv3` directory from the cloned repository.

## Development

### Setup

```bash
git clone https://github.com/Tylerkinross-Dev/BetterSchoolboxPlus.git
cd BetterSchoolboxPlus
bun install
```

### Usage

To launch Chrome with the extension loaded, run `bun dev`.

To build the extension, run either:

- `bun run build`, where the compiled extension will be available at `dist/chrome-mv3`...
- or `bun run zip`, where the zipped extension ready for the Chrome Web Store can be found in `dist/`.

## 💝 Credits and license

Better Schoolbox+ is a modified version of [Schooltape](https://github.com/schooltape/schooltape) by [42willow](https://github.com/42willow) and contributors.

Modified by [Tyler Kinross](https://tylerkinross.dev) in 2026: removed the links to the Schooltape website, message of the day, user snippets and Censor; added grey themes, profiles, a main switch and refresh button, layout templates, an element style picker, custom backgrounds, top tab and sidebar controls, and kept teachers' table and box colours; the logo and profile photo are left untouched by default.

Like the original, it is free software under the GNU General Public License v3.0. See [LICENSE.md](LICENSE.md). Not affiliated with Schoolbox or Schooltape.
