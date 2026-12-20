"""Code listing figures taken from the mcp-blueprint sources (CDS and JavaScript).

Lines are read from the source files themselves, so the figures always match the code.
Run:  python make_cds_snippets.py  ->  fig-cds-*.png / fig-js-*.png (300 dpi) and .svg next to this file.
"""
import re
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

OUT = Path(__file__).parent
PROJECT_DIR = OUT.parents[1] / "mcp-blueprint"
PROJECT_NAME = "mcp-blueprint"

CODE_FONT = 10
MARGIN = 0.3
GUTTER_W = 0.6
PAD = 0.18
LINE_H = 0.24
NOTE_H = 0.4
LONG_LINE = 100

plt.rcParams.update(
    {
        "font.family": "serif",
        "font.serif": ["Times New Roman", "Liberation Serif", "DejaVu Serif"],
    }
)

# Muted palette: bold / italic carry the meaning, color is only a light hint.
STYLES = {
    "keyword": {"color": "#1F3A5F", "fontweight": "bold"},
    "annotation": {"color": "#5B3F8C"},
    "string": {"color": "#7A3B2E", "style": "italic"},
    "comment": {"color": "#777777", "style": "italic"},
    "plain": {"color": "#111111"},
}
COMMENT = r"(?P<comment>//.*)"
KEYWORD = r"|(?P<keyword>\b(?:{})\b)"
PLAIN = r"|(?P<plain>\s+|\w+|.)"
LANGUAGES = {
    "cds": re.compile(
        COMMENT
        + r"|(?P<string>'[^']*')"
        + r"|(?P<annotation>@[\w.]+)"
        + KEYWORD.format("service|entity|key|annotate|with|function|action|returns")
        + PLAIN
    ),
    "js": re.compile(
        COMMENT
        + r"|(?P<string>'[^']*'|`[^`]*`)"
        + KEYWORD.format("async|function|const|await|return|if|let|new|throw|require")
        + PLAIN
    ),
}

# (output name, file relative to mcp-blueprint, language, line ranges, shorten @mcp.instructions)
# Several ranges are joined with a "// ..." marker where lines are omitted.
SNIPPETS = [
    ("fig-cds-service", "srv/main-service.cds", "cds", [(1, 26)], True),
    ("fig-cds-listrecords", "srv/main-service.cds", "cds", [(30, 45)], False),
    ("fig-cds-annotate", "srv/main-service.cds", "cds", [(195, 206)], False),
    ("fig-js-listrecords", "srv/handlers/record-reads.js", "js", [(1, 21)], False),
    ("fig-js-main-service", "srv/main-service.js", "js", [(2, 3), (9, 15), (35, 37)], False),
]


def tokenize(line, in_block, token_re):
    """Split one line into (text, kind) tokens; in_block tells whether a /* */ comment is open."""
    tokens = []
    i = 0
    while i < len(line):
        if in_block or line.startswith("/*", i):
            end = line.find("*/", i if in_block else i + 2)
            stop = len(line) if end == -1 else end + 2
            tokens.append((line[i:stop], "comment"))
            in_block = end == -1
            i = stop
            continue
        match = token_re.match(line, i)
        kind = match.lastgroup
        if tokens and tokens[-1][1] == kind and kind == "plain":
            tokens[-1] = (tokens[-1][0] + match.group(), kind)
        else:
            tokens.append((match.group(), kind))
        i = match.end()
    return tokens, in_block


def shorten(line):
    if line.lstrip().startswith("@mcp.instructions") and len(line) > LONG_LINE:
        return "@mcp.instructions: '...'"
    return line


def mono_char_width(dpi=300):
    # Glyph advances are hinted to whole pixels, so measure at the dpi used for saving.
    fig = plt.figure(figsize=(8, 1), dpi=dpi)
    ax = fig.add_axes([0, 0, 1, 1])
    renderer = fig.canvas.get_renderer()

    def text_width(count):
        probe = ax.text(0, 0, "M" * count, family="monospace", fontsize=CODE_FONT)
        width_px = probe.get_window_extent(renderer).width
        probe.remove()
        return width_px

    width = (text_width(80) - text_width(40)) / dpi / 40
    plt.close(fig)
    return width


def listing_figure(name, relative_file, language, ranges, shorten_long):
    source = (PROJECT_DIR / relative_file).read_text(encoding="utf-8").splitlines()
    token_re = LANGUAGES[language]
    rows = []  # (line number, text); the number is None for an omission marker
    for index, (first, last) in enumerate(ranges):
        if index and first > ranges[index - 1][1] + 1:
            indent = len(source[first - 1]) - len(source[first - 1].lstrip())
            rows.append((None, " " * indent + "// ..."))
        rows.extend((number, source[number - 1]) for number in range(first, last + 1))
    shortened = False
    if shorten_long:
        short = [(number, shorten(text)) for number, text in rows]
        shortened = short != rows
        rows = short
    lines = [text for _, text in rows]

    char_w = mono_char_width()
    code_w = max(len(line) for line in lines) * char_w + 0.4
    width = 2 * MARGIN + GUTTER_W + code_w
    body_h = len(lines) * LINE_H + 2 * PAD
    height = 2 * MARGIN + body_h + NOTE_H

    fig = plt.figure(figsize=(width, height), facecolor="white")
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(0, width)
    ax.set_ylim(0, height)
    ax.axis("off")

    left = MARGIN
    right = width - MARGIN
    bottom = MARGIN + NOTE_H
    top = bottom + body_h
    ax.add_patch(Rectangle((left, bottom), right - left, body_h, facecolor="#F7F7F7", edgecolor="#BBBBBB",
                           linewidth=0.8))
    ax.plot([left + GUTTER_W] * 2, [bottom, top], color="#DDDDDD", linewidth=0.8)

    code_x = left + GUTTER_W + 0.2
    in_block = False
    for i, (number, line) in enumerate(rows):
        y = top - PAD - LINE_H * (i + 0.5)
        if number is not None:
            ax.text(left + GUTTER_W - 0.15, y, str(number), ha="right", va="center", fontsize=CODE_FONT,
                    family="monospace", color="#999999")
        tokens, in_block = tokenize(line, in_block, token_re)
        col = 0
        for text, kind in tokens:
            stripped = text.lstrip()
            if stripped:
                ax.text(code_x + (col + len(text) - len(stripped)) * char_w, y, stripped, ha="left", va="center",
                        fontsize=CODE_FONT, family="monospace", **STYLES[kind])
            col += len(text)

    spans = ", ".join(f"{a}-{b}" if a != b else str(a) for a, b in ranges)
    note = f"Source: {PROJECT_NAME}/{relative_file}, lines {spans}"
    if len(ranges) > 1:
        note += " (other lines omitted)"
    if shortened:
        note += " (the long @mcp.instructions text is shortened)"
    ax.text(left, MARGIN + NOTE_H / 2, note, ha="left", va="center", fontsize=9.5, style="italic",
            color="#555555")

    fig.savefig(OUT / f"{name}.png", dpi=300, facecolor="white")
    fig.savefig(OUT / f"{name}.svg", facecolor="white")
    plt.close(fig)


def main():
    for name, relative_file, language, ranges, shorten_long in SNIPPETS:
        listing_figure(name, relative_file, language, ranges, shorten_long)


if __name__ == "__main__":
    main()
