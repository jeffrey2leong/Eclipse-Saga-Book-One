# Contributing

Thank you for your interest. This is a personal, spare-time project, so please read this short page first.

## The quickest ways to help

- **Play the game and tell me what broke.** Open an issue. Say what you did, what you expected and what happened, and which browser you used.
- **Tell me about a question that is wrong or unclear.** Book One has 42 questions, and two more in the hero chapters. If an answer is wrong, or a child could not understand the words, open an issue and quote the question.
- **Suggest an idea.** Open an issue.
- **Fix a typo or a small bug.** Pull requests are welcome.

## Before a larger change

Please open an issue first and describe what you would like to change. The story, the characters and the art direction are decided by the author, so a large pull request that changes them may not be merged. Talking first saves your time.

## Working on the code

- The game is one HTML page with plain JavaScript: no framework and no build step. See "Run it on your own computer" in the [README](README.md).
- The game code is in `js/`. Most of it is shared with Books Two and Three. The hero chapters of Lyra and Ren are in `js/stories1.js`.
- `js/travel.js` is the same file in every book. If you change it here, say so in the pull request, because it must be copied to the other books.
- Keep the style of the file you are editing.
- Test your change before you send it. Load `tools/layoutcheck.js` and `tools/playtest.js` in the game page and run `layoutTour()` and `playtest(40)`: the first must report nothing, the second must reach the ending with no errors.
- Before pushing, run `python tools/size_check.py`. No file may be over 100 MB.
- Do not add pictures, sound or text that you do not have the right to share.

## Licence

By contributing you agree that your code is released under the [MIT licence](LICENSE) of this repository.

## Behaviour

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
