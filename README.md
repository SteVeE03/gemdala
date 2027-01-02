# Gemdala

A calm gem-painting game for the browser. Pick a number, swipe, and sparkling stones drop into place.

**[Play it in your browser](https://stevee03.github.io/gemdala/)**

![Replay of a finished picture: an owl appears gem by gem](docs/replay.webp)

- **136 pictures**, from small mandalas with about 200 gems to scenes with more than 4,000 gems
- **Nine cuts in many sizes**: triangles, squares, ovals, baguettes, hearts and more fit together like real jewelry, with up to 32 numbers per picture
- **Square-gem mosaics** that look like classic diamond painting
- **Gems sparkle when you tilt your phone**, if you allow the motion sensor
- **Endless new mandalas** from a built-in generator
- **No ads, no account, no tracking.** Everything stays in your browser
- **Works offline** after the first visit and can be installed to the home screen
- **No dependencies and no build step**: plain JavaScript and WebGL2

![The library and a half-finished mandala](docs/screens.webp)

## Run it

```bash
python3 -m http.server 8000 --directory public
```

Then open <http://localhost:8000>. Any static web server works. Installing and offline use need HTTPS (or localhost).

## How to play

| | Touch | Mouse |
|---|---|---|
| Place gems | swipe with one finger | hold and drag |
| Zoom | two fingers | wheel |
| Move, rotate | two fingers | not available yet |
| See the whole picture | double-tap | double-click |

Only slots with the selected number accept gems, so you cannot make a mistake. Stuck on the last tiny gem? **Help** takes you there.

## How it works

A picture is a short list of *groups* (rings, lines, arcs, grids) instead of thousands of single gems. That keeps a 2,000-gem mandala at a few kilobytes. The generator builds pictures from the same groups and checks every one: no overlapping gems, nothing too small, nothing outside the frame.

| File | Job |
|---|---|
| `public/js/bild.js` | picture format, validation, hit testing |
| `public/js/generator.js` | mandalas and patterns |
| `public/js/zeichner.js` | WebGL2 drawing |
| `public/js/malen.js` | gestures and game flow |
| `public/js/kippen.js` | sparkle on tilt |
| `public/js/stand.js` | saving progress |
| `werkzeug/` | tools that build the picture catalogue and gem textures |

Names and comments in the code are German, because the app started as a private German one. The interface is English.

After changing anything in `public/`, run `node werkzeug/stempel.mjs` so installed copies notice the update. The quick tests need Node 22 and take less than a minute:

```bash
node --test test/k*.test.js test/malen.test.js test/schliffe.test.js
```

`node --test` runs everything. That takes several minutes, because it also generates and checks more than a thousand fresh pictures.

## Good to know

- Progress lives in the browser. Clearing site data deletes it, and it does not sync between devices.
- The version in this repository was checked in Firefox at desktop, Android and iPhone screen sizes, with simulated input. It has not been tested in Chrome or Safari, or on a real phone.

## Built with AI

Claude wrote the code and drew the pictures as code. A human decided what to build. [How that went, including the feedback loop and what broke](docs/how-it-was-built.md).

## License

[MIT](LICENSE)
