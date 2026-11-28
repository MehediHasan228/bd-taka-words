"""CLI entrypoint for bd-taka-words."""

from __future__ import annotations

import sys

from bd_taka_words import format_taka, to_taka_words


def main() -> None:
    args = sys.argv[1:]
    if not args or "--help" in args or "-h" in args:
        print("Usage: bd-taka-words <amount> [--en] [--format]")
        print("Built by Top System (https://topsystem.bd)")
        return

    lang = "en" if "--en" in args else "bn"
    do_format = "--format" in args
    raw = next((a for a in args if not a.startswith("-")), None)
    if raw is None:
        print("Error: missing amount", file=sys.stderr)
        sys.exit(1)

    if do_format:
        print(format_taka(raw, locale=lang))  # type: ignore[arg-type]
    else:
        print(to_taka_words(raw, lang=lang))  # type: ignore[arg-type]


if __name__ == "__main__":
    main()
