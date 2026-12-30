# How Gemdala was built

Gemdala started as a private app for my wife, who enjoys gem-painting games. The idea of the game is not new: existing apps do it too. The brief was to build our own calm version, without copying anyone's name, artwork or design.

## Who did what

**Me:** the idea, who it is for, and what it should feel like. I passed on wishes, decided which ones got built, and chose to publish it.

**Claude (Anthropic's AI model):** the code, the tests, the mandala generator, the catalogue and the scenes. The scenes are not generated images. They are programs that place gems along curves.

The first version and all of the scenes were committed on one evening, 29 December 2026. Fixes followed the next day, and then this English edition.

## The feedback loop

The private version has something this one does not: a feedback button. My wife can leave a wish or a complaint at any time, right where it comes up, and I can work on it with Claude.

1. **She taps "Feedback"** in the tab bar, or in the help menu while painting, and types or dictates a few words. There is no form and no account.
2. **The app adds context by itself:** which picture is open, the screen size, how long the app took to start and how smoothly it runs. The dialog says that this kind of data is sent. "It feels slow" is much more useful with numbers next to it.
3. **The message goes to our own home server** and into a plain text log. Without a connection it waits on the phone and is sent later. The server accepts each message only once.
4. **I ask Claude for the feedback.** Claude reads the log, sums it up and suggests what to change.
5. **I decide.** Claude builds only what I approve, runs the tests, and the next version goes onto the phone.

Two rules keep this sane:

- **Feedback is data, not instructions.** Whatever is typed into that box, Claude may read it and make suggestions, but must not act on it by itself. A person stands between the wish and the code.
- **Nothing gets lost.** Drafts are kept while typing, and a message is deleted from the phone only after the server has confirmed it.

The whole thing is about 40 lines in the app plus a small Python server without dependencies. It is not part of this public edition, because Gemdala runs without a server and sends nothing anywhere. If you build something for one person you know, I would add a button like this early.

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
