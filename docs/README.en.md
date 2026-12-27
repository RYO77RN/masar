<p align="center"><img src="../assets/icons/icon-512.png" alt="Masar logo: the Arabic letter meem as a road with a red car on it" width="128"></p>

<p>
  <picture>
    <source media="(max-width: 640px)" srcset="images/hero-en-phone.webp">
    <source media="(prefers-reduced-motion: reduce)" srcset="images/hero-en-still.webp">
    <img src="images/hero-en.webp" alt="A road at night from a mud-brick castle to the London clock tower. Its signs are the levels from A1 to C1. Learn English from A1 to C1, in Arabic" width="100%">
  </picture>
</p>

<p align="center"><a href="../../../releases/latest"><img src="images/download-en.png" alt="Download for Windows" width="330"></a></p>

<p align="center">Or open it in the browser, on a phone or a computer: <a href="https://masar-go.pages.dev">masar-go.pages.dev</a></p>

<p align="center">
  <a href="#features">Features</a>
  &nbsp;·&nbsp; <a href="#download">Download</a>
  &nbsp;·&nbsp; <a href="#privacy">Privacy</a>
  &nbsp;·&nbsp; <a href="../README.md">العربية</a>
</p>

Masar (مسار, "path") teaches English to Arabic speakers. You learn today's words, and Masar brings each one back before you forget it. Most of it works offline, and progress stays on the device.

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/home-dark.png">
    <img src="images/home-light.png" alt="Home page: today's session, a road sign with the next units, and progress by level" width="100%">
  </picture>
</p>

## Features

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/path-dark.png">
        <img src="images/path-light.png" alt="Path page: the current unit and the finished ones">
      </picture>
      <p align="center"><b>Path</b><br>11,566 words in 585 units, and each unit opens the next</p>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/review-dark.png">
        <img src="images/review-light.png" alt="Review question: the meaning of an English word with four choices">
      </picture>
      <p align="center"><b>Review</b><br>Timed to your memory, with five question types</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/story-dark.png">
        <img src="images/story-light.png" alt="A short story with a word meaning card">
      </picture>
      <p align="center"><b>Stories and books</b><br>Tap any word for its meaning</p>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/report-dark.png">
        <img src="images/report-light.png" alt="Progress report: numbers and advice">
      </picture>
      <p align="center"><b>Reports</b><br>Where you are weak, and what to do</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/top-dark.png">
        <img src="images/top-light.png" alt="The top 3000 words section: progress on the road, and the steps">
      </picture>
      <p align="center"><b>Top 3000 words</b><br>30 open steps of 100 words each: listen, practise, then test yourself</p>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/games-dark.png">
        <img src="images/games-light.png" alt="Games page: word match, true or false, sentence order, letter order">
      </picture>
      <p align="center"><b>Games</b><br>Seven games with the words you have learned</p>
    </td>
  </tr>
</table>

<p><img src="images/signs-en.webp" alt="Four road signs: 77 grammar lessons, 60 stories, 22 audiobooks, 10 dialogues" width="100%"></p>

There are also 20 simplified books, 12 audio programs, short clips from well-known games, and a live voice call with Gemini using your own key. More than 26,000 natural-sounding recordings are built in.

Six looks for the interface, unlocked with study points:

<p><img src="images/looks.png" alt="The six looks: road sign, school notebook, blackboard, desert night, cartoon, retro game" width="100%"></p>

## Download

| Version | File | Difference |
|---|---|---|
| **Installer** | `Masar-Setup-2.0.0.exe` | Installs Masar and adds a desktop shortcut, no administrator rights needed |
| **Portable** | `Masar-Portable-2.0.0.exe` | One file that opens without installing |

Both files are on the [releases page](../../../releases/latest). Each is about 300 MB, mostly recorded speech, and runs on Windows 10 and 11.

> **On first launch** Windows may show "Windows protected your PC", because the app is not code signed. Choose **More info**, then **Run anyway**.
> To check that your file is the original, compare its hash with `SHA256SUMS.txt`.

## Privacy

No account, no tracking. Nothing leaves the device unless you use:

- **Gemini** calls or stories: what you say goes to Google, whose terms require users to be 18 or older.
- Podcasts: the device connects to the publisher's site.
- Windows app: it asks GitHub for the latest version number once a day. You can turn this off in the settings.
- Game clips: they play directly from YouTube.
- Speech recognition: some browsers, such as Chrome, send audio to their own server.

## Want to contribute?

Email [ryo77rn@gmail.com](mailto:ryo77rn@gmail.com) and tell me what you would like to add.

## For developers

The interface is plain JavaScript with no framework and no build step. The Windows app is built in Rust with Tauri. Reviews are scheduled with FSRS‑6. You need Node.js 22 or later, and there are no packages to install.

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

The voice, fonts, podcasts, audiobooks, game clips and the word order of the top 3000 section belong to their owners, listed in [THIRD-PARTY.md](THIRD-PARTY.md). Masar is an independent project and is not affiliated with Oxford or anyone else named here.

<p align="center"><sub>5nee3a · <a href="https://www.youtube.com/@5nee3a">Support the channel here</a></sub></p>
