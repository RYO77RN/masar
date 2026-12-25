<p><img src="images/banner.png" alt="Green road sign: Masar, English from A1 to C1 for Arabic speakers, with the number of words in each level" width="100%"></p>

<p align="center">
  <a href="../../../releases/latest"><b>Download for Windows</b></a>
  &nbsp;·&nbsp; <a href="#features">Features</a>
  &nbsp;·&nbsp; <a href="#privacy">Privacy</a>
  &nbsp;·&nbsp; <a href="#for-developers">For developers</a>
  &nbsp;·&nbsp; <a href="../README.md">العربية</a>
</p>

Masar (مسار, "path") is a free, open source app that teaches English to Arabic speakers. Most of it works offline, and progress stays on the device.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/home-dark.png">
  <img src="images/home-light.png" alt="Home page: today's session, a road sign with the next units, and progress by level" width="100%">
</picture>

## Download

| Version | File | Difference |
|---|---|---|
| **Installer** | `Masar-Setup-1.9.2.exe` | Installs Masar and adds a desktop shortcut, no administrator rights needed |
| **Portable** | `Masar-Portable-1.9.2.exe` | One file that opens without installing |

Both files are on the [releases page](../../../releases/latest). Each is about 290 MB, mostly recorded speech, and runs on Windows 10 and 11.

> **On first launch** Windows may show "Windows protected your PC", because the app is not code signed. Choose **More info**, then **Run anyway**.
> To check that your file is the original, compare its hash with `SHA256SUMS.txt`.

## Features

| Section | What is in it |
|---|---|
| **Path** | 11,566 words in 585 units from A1 to C1. A short test opens the next unit |
| **Review** | FSRS-6 spaced repetition and five question types |
| **Grammar** | 77 lessons explained in Arabic, with audio examples and exercises |
| **Stories and books** | 60 stories and 20 simplified books. Tap any word for its meaning |
| **Listening** | 12 audio programs, 22 audiobooks, and short clips from well-known games |
| **Conversation** | 10 guided dialogues, and a live voice call with Gemini using your own key |
| **Reports** | Advice based on your answers, and the next report says whether it helped |
| **Voice** | More than 15,000 natural-sounding recordings built in |

Screenshots of each section are in the [Arabic README](../README.md#المزايا).

## Privacy

No account, no ads, no tracking. Nothing leaves the device unless you use:

- **Gemini** calls or stories: what you say goes to Google, whose terms require users to be 18 or older.
- Podcasts: the device connects to the publisher's site.
- Game clips: they play directly from YouTube.
- Speech recognition: some browsers, such as Chrome, send audio to their own server.

## For developers

The interface is plain JavaScript with no framework and no build step. The Windows app is built in Rust with Tauri. You need Node.js 22 or later, and there are no packages to install.

Run the site locally:

```bash
npm start
```

Run the tests:

```bash
npm test
```

The [architecture](ARCHITECTURE.md), [build](BUILD.md) and [contributing](CONTRIBUTING.md) guides are in Arabic. Issues and pull requests in English are welcome.

## License

Masar's code and original content (words, lessons, stories, drawings) are under the [MIT license](../LICENSE).

The voice, fonts, podcasts, audiobooks and game clips belong to their owners, listed in [THIRD-PARTY.md](THIRD-PARTY.md). Masar is an independent project and is not affiliated with Oxford or anyone else named here.

<p align="center">Directed by ريـــــــــان | 5nee3a<br><a href="https://www.youtube.com/@5nee3a">Support the channel here</a></p>
