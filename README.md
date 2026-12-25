<p align="center"><img src="src/icons/128.png" width="96" alt="Rastchin logo"></p>

# Rastchin

**English** | [فارسی](README.fa.md)

Rastchin is a Chrome extension that opens Markdown files as readable pages and works out the reading direction by itself. Persian, Arabic and Hebrew run right to left, English runs left to right, and a file that mixes them gets both.

![A Persian guide with English terms, read right to left](docs/persian-light.png)

![An English checklist with a Persian paragraph, dark theme](docs/english-dark.png)

## How it picks the direction

Browsers usually look at the first letter. That breaks as soon as a Persian sentence starts with "Claude Code" or a bit of `code`.

Rastchin counts words instead. It compares the right-to-left words with the left-to-right ones in each block, leaves code and URLs out of the count, and sets the page direction from the whole document. Bullets, quote borders, table columns and the sidebar move to the matching side. Code and formulas stay left to right. The exception is code without a language name that is mostly Persian, Arabic or Hebrew words.

## What it does

- Folder tree with a filter that also looks inside folders you haven't opened
- Contents list that follows your place on the page
- Light and dark themes, centered or full-width text
- Reloads the page when you save the file
- Code highlighting with a copy button, KaTeX formulas, Mermaid diagrams
- Footnotes, task lists, alert boxes, `[[toc]]`, emoji and a few more, each with its own switch
- Menus in English or Persian

Everything runs on your computer. Rastchin has no account and no server, and it doesn't collect anything. Images and other media that a document links from the web still load from the web. The [privacy policy](PRIVACY.md) has the details.

## Install

1. Download `rastchin-1.0.0.zip` from the [latest release](https://github.com/alirezanamazian/rastchin/releases/latest) and unzip it somewhere permanent. Chrome reads the extension from that folder every time it starts.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder.
4. Open **Details** on Rastchin and turn on **Allow access to file URLs**. Local files won't open without it.

If you use another Markdown extension, turn it off. Two of them on one page get in each other's way.

Then drag an `.md` file into Chrome, or open a folder such as `file:///Users/you/notes/`. Rastchin only takes over folders that contain Markdown.

## Shortcuts

| Keys | Action |
| --- | --- |
| `/` | Filter files and headings |
| `Alt+Shift+B` | Sidebar |
| `Alt+Shift+C` | Centered or full width |
| `Alt+Shift+T` | Light or dark |
| `Alt+Shift+R` | Auto refresh on or off |

On a Mac, `Alt` is the Option key.

## Permissions

`storage` keeps your settings. Access to `file:///` lets it read the Markdown file you opened and list the folders around it. Only pages opened from your own disk can ask for that, so a website can't use the extension to reach your files.

It also runs on web addresses that end in `.md`, `.markdown`, `.mkd`, `.mdx` or `.mdc`, and leaves them alone when the server sends a normal web page.

## Build it yourself

```bash
npm ci --ignore-scripts
npm run build
```

Load the `dist` folder as above. `npm test` builds the extension and checks it in a real Chrome with a throwaway profile. The default path is Chrome on macOS; set `CHROME` to use another one.

## Credits

The feature list follows [Markdown Reader](https://github.com/md-reader/md-reader). Rastchin is a separate project with its own code. It stands on [markdown-it](https://github.com/markdown-it/markdown-it), [highlight.js](https://highlightjs.org), [KaTeX](https://katex.org), [Mermaid](https://mermaid.js.org) and [DOMPurify](https://github.com/cure53/DOMPurify). Their licenses ship with every build.

[MIT](LICENSE)
