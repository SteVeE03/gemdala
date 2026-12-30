# How Gemdala was built

Gemdala started as a private app for my wife, who enjoys gem-painting games. The idea of the game is not new: existing apps do it too. The brief was to build our own calm version, without copying anyone's name, artwork or design.

## Who did what

**Me:** the idea, who it is for, and what it should feel like. I passed on wishes, decided which ones got built, and chose to publish it.

**Claude (Anthropic's AI model):** the code, the tests, the mandala generator, the catalogue and the scenes. The scenes are not generated images. They are programs that place gems along curves.

The first version and all of the scenes were committed on one evening, 29 December 2026. Fixes followed the next day, and then this English edition.

## What went wrong

**The whale had no eye.** To keep the number of gem types manageable, a tool merges rare ones into common ones. The eye was a single gem, so it vanished. Every automatic check passed. Now a scene can name gems that must survive, and faces get looked at up close.

**Double-tap failed with real fingers.** The code treated a touch as a swipe after 80 milliseconds. Real taps often last longer. The fix was to judge a tap by how far the finger moved and to allow it up to 300 milliseconds. There are now tests for several tap speeds.

**The generator could run forever.** One starting number sent it into an endless loop. That number is now a test.

**Buttons and gems did not line up.** In pictures with few gem types, the tray buttons were centred but the gems were drawn on the left, so tapping a gem selected the wrong one, or nothing. All tests were green. It only showed up in a screenshot while preparing this edition.

**Translating titles nearly broke a tool.** Picture IDs were built from German titles. Changing the titles would have made the catalogue tool stop with an error.

## What I take from it

- Automatic tests caught broken geometry well. They did not catch a whale that looks wrong. Somebody has to look.
- Clear limits helped: no framework, no accounts, no extra features.
- Saved progress needs protection from the first day. A test makes sure a published picture never changes, because that would scramble half-finished work.
