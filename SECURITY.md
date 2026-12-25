# Security

## Reporting a problem

Please report a security problem **privately**, not in a public issue:

1. Open the repository's **Security** tab.
2. Choose **Report a vulnerability**.

This sends the report to the author only. You can expect a first reply within a week. This is a spare-time project, so please allow time for a fix.

## What is in scope

- The game's code in this repository
- The Windows launcher (`tools/launcher`), a small local web server that serves the game folder to the same computer and keeps saves as files
- Travel between the books (`js/travel.js`): how one book reads the save of another

## Good to know

- The game runs entirely in the browser. It has no accounts, collects no personal data and sends nothing to a server. Saves are kept in the browser's own storage, or as files beside the launcher.
- Travel between the books stays on your device. On the web, the three books are on the same site and read each other's saves in the browser's own storage. On a laptop, the launcher reads the saves folder of the book next to it. A book never writes into another book's saves.
- `js/lib/three` is the three.js library, included unchanged. Problems in it are best reported to the three.js project.
- This repository uses GitHub secret scanning with push protection, Dependabot alerts and security updates, private vulnerability reporting and CodeQL code scanning. The `main` branch is protected by a ruleset.

## Supported versions

Only the latest version on the play link is supported.
