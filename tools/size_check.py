"""Checks the repository against GitHub's size limits. Run it from the game folder before a push:

    python tools/size_check.py

Limits (GitHub): a single file must be under 100 MB (a push with a bigger file is refused; a warning starts at 50 MB);
a published GitHub Pages site should stay under 1 GB. The game grows with every book, so this is checked every time.
Exit code 1 means: do not push."""
import os, subprocess, sys

FILE_LIMIT, FILE_WARN, SITE_LIMIT, SITE_WARN = 100, 50, 1000, 800      # megabytes


def main():
    root = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, check=True).stdout.strip()
    names = subprocess.run(["git", "-C", root, "ls-files", "-z"], capture_output=True, check=True).stdout.decode("utf-8").split("\0")
    sizes = [(os.path.getsize(os.path.join(root, n)) / 1048576, n) for n in names if n and os.path.exists(os.path.join(root, n))]
    total, big = sum(s for s, _ in sizes), sorted(sizes, reverse=True)
    folders = {}
    for s, n in sizes:
        key = "/".join(n.split("/")[:3]) if n.count("/") >= 3 else n.rsplit("/", 1)[0] if "/" in n else "."
        folders[key] = folders.get(key, 0) + s
    print("tracked files: %d, total %.0f MB (site limit %d MB)" % (len(sizes), total, SITE_LIMIT))
    for k, v in sorted(folders.items(), key=lambda kv: -kv[1])[:8]:
        print("  %6.0f MB  %s" % (v, k))
    print("largest files:")
    for s, n in big[:5]:
        print("  %6.1f MB  %s" % (s, n))
    bad = [n for s, n in sizes if s >= FILE_LIMIT]
    warn = [n for s, n in sizes if FILE_WARN <= s < FILE_LIMIT]
    if warn:
        print("WARNING, over %d MB:" % FILE_WARN, ", ".join(warn))
    if total >= SITE_WARN:
        print("WARNING: the site is at %.0f MB, close to the %d MB limit. Shrink models or sound before adding more." % (total, SITE_LIMIT))
    if bad or total >= SITE_LIMIT:
        print("STOP: over the limit:", ", ".join(bad) if bad else "whole site")
        return 1
    print("OK: every file is under %d MB and the site is under %d MB" % (FILE_LIMIT, SITE_LIMIT))
    return 0


if __name__ == "__main__":
    sys.exit(main())
