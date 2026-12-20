"""Generate paper-style figures for abap-mcp-intro.md.

White background, thin black lines, serif font, light-gray container fill.
Run:  python make_figures.py   ->  fig-*.png (300 dpi) and fig-*.svg next to this file.
"""
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

OUT = Path(__file__).parent

LINE = 1.0
PAD = 0.25
BAND = 0.45
LEAF_H = 0.65
ROW_GAP = 0.2
MARGIN = 0.25
GRAY = "#EFEFEF"
WHITE = "#FFFFFF"

plt.rcParams.update(
    {
        "font.family": "serif",
        "font.serif": ["Times New Roman", "Liberation Serif", "DejaVu Serif"],
    }
)


def canvas(width, height):
    fig = plt.figure(figsize=(width, height), facecolor=WHITE)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(0, width)
    ax.set_ylim(0, height)
    ax.axis("off")
    return fig, ax


def rect(ax, x, y, w, h, fill):
    ax.add_patch(Rectangle((x, y), w, h, facecolor=fill, edgecolor="black", linewidth=LINE))


def leaf(ax, x, y, w, text):
    rect(ax, x, y, w, LEAF_H, WHITE)
    ax.text(x + w / 2, y + LEAF_H / 2, text, ha="center", va="center", fontsize=11)


def container(ax, x, y, w, h, title, fill=GRAY):
    rect(ax, x, y, w, h, fill)
    ax.plot([x, x + w], [y + h - BAND] * 2, color="black", linewidth=LINE)
    ax.text(x + w / 2, y + h - BAND / 2, title, ha="center", va="center", fontsize=12, fontweight="bold")


def leaves_row(ax, x, y, w, labels):
    count = len(labels)
    leaf_w = (w - PAD * (count + 1)) / count
    for i, label in enumerate(labels):
        leaf(ax, x + PAD + i * (leaf_w + PAD), y, leaf_w, label)


def save(fig, name):
    fig.savefig(OUT / f"{name}.png", dpi=300, facecolor=WHITE)
    fig.savefig(OUT / f"{name}.svg", facecolor=WHITE)
    plt.close(fig)


def single_row_height():
    return BAND + PAD + LEAF_H + PAD


def flat_figure(name, title, labels, width):
    container_w = width - 2 * MARGIN
    container_h = single_row_height()
    fig, ax = canvas(width, container_h + 2 * MARGIN)
    container(ax, MARGIN, MARGIN, container_w, container_h, title)
    leaves_row(ax, MARGIN, MARGIN + PAD, container_w, labels)
    save(fig, name)


def rap_endpoint_figure():
    width = 8.6
    outer_w = width - 2 * MARGIN
    inner_w = outer_w - 2 * PAD
    endpoint_h = single_row_height()
    source_h = BAND + PAD + 2 * LEAF_H + ROW_GAP + PAD
    outer_h = BAND + PAD + source_h + PAD + endpoint_h + PAD

    fig, ax = canvas(width, outer_h + 2 * MARGIN)
    container(ax, MARGIN, MARGIN, outer_w, outer_h, "RAP Endpoint")

    inner_x = MARGIN + PAD
    source_y = MARGIN + PAD
    endpoint_y = source_y + source_h + PAD

    container(ax, inner_x, source_y, inner_w, source_h, "3.2 Source Layer", WHITE)
    bottom_row_y = source_y + PAD
    top_row_y = bottom_row_y + LEAF_H + ROW_GAP
    leaves_row(ax, inner_x, top_row_y, inner_w, ["3.2.1 Database Table", "3.2.2 Functional Module"])
    leaves_row(ax, inner_x, bottom_row_y, inner_w, ["3.2.3 ABAP Class", "3.2.4 BOPF Object"])

    container(ax, inner_x, endpoint_y, inner_w, endpoint_h, "3.1 Endpoint Layer", WHITE)
    leaves_row(
        ax, inner_x, endpoint_y + PAD, inner_w, ["3.1.1 Web API - V2 / V4", "3.1.2 UI OData - Fiori V2 / V4"]
    )
    save(fig, "fig-rap-endpoint")


def grouping_figure(name, groups, container_w, gap):
    count = len(groups)
    width = 2 * MARGIN + count * container_w + (count - 1) * gap
    container_h = single_row_height()
    fig, ax = canvas(width, container_h + 2 * MARGIN)
    for i, (title, labels) in enumerate(groups):
        x = MARGIN + i * (container_w + gap)
        container(ax, x, MARGIN, container_w, container_h, title)
        leaves_row(ax, x, MARGIN + PAD, container_w, labels)
    save(fig, name)


# (name, comment, children); children is None for files and a list for folders.
PROJECT_TREE = (
    "mcp-blueprint/",
    "",
    [
        ("package.json", "CAP project and MCP plugin configuration", None),
        (".env.example", "Template for SAP URL and credentials", None),
        (".gitignore", "node_modules, .env, *.log", None),
        ("README.md", "", None),
        (
            "srv/",
            "",
            [
                ("main-service.cds", "Tool schema: functions and actions, MCP instructions", None),
                ("main-service.js", "Registers every handler with this.on(...)", None),
                ("credentials.js", "Credential loader (SSO cookie, Windows vault, env)", None),
                ("lib/", "", [("http.js", "Axios client factory, CSRF helper, OData utilities", None)]),
                (
                    "handlers/",
                    "",
                    [
                        ("record-reads.js", "Filtered GET and navigation property", None),
                        ("record-writes.js", "POST with CSRF token, function import", None),
                        ("guid-list-reads.js", "Batch read: many IDs fetched in one request", None),
                        ("assignment-actions.js", "Shared helper for paired assign / unassign", None),
                        ("two-step-reads.js", "Lookup in one service, details from another", None),
                    ],
                ),
                ("metadata/", "OData V2 EDMX reference files (not used at runtime)", []),
            ],
        ),
    ],
)

TREE_ROW_H = 0.32
TREE_INDENT = 0.45
TREE_STUB = 0.2
TREE_LINE = "#555555"


def flatten_tree(node, depth, last_flags, rows):
    name, comment, children = node
    rows.append((depth, name, comment, children is not None, list(last_flags)))
    for i, child in enumerate(children or []):
        flatten_tree(child, depth + 1, last_flags + [i == len(children) - 1], rows)


def project_layout_figure():
    rows = []
    flatten_tree(PROJECT_TREE, 0, [], rows)

    width = 8.8
    comment_offset = 3.6
    container_w = width - 2 * MARGIN
    container_h = BAND + PAD + len(rows) * TREE_ROW_H + PAD
    fig, ax = canvas(width, container_h + 2 * MARGIN)
    container(ax, MARGIN, MARGIN, container_w, container_h, "MCP Blueprint - Project Layout", WHITE)

    x0 = MARGIN + PAD
    first_top = MARGIN + container_h - BAND - PAD

    def column_x(level):
        return x0 + (level - 1) * TREE_INDENT + 0.12

    for i, (depth, name, comment, is_dir, last_flags) in enumerate(rows):
        top = first_top - i * TREE_ROW_H
        mid = top - TREE_ROW_H / 2
        bottom = top - TREE_ROW_H
        for level in range(1, depth):
            if not last_flags[level - 1]:
                ax.plot([column_x(level)] * 2, [top, bottom], color=TREE_LINE, linewidth=0.8)
        if depth == 0:
            name_x = x0
        else:
            cx = column_x(depth)
            ax.plot([cx, cx], [top, mid if last_flags[depth - 1] else bottom], color=TREE_LINE, linewidth=0.8)
            ax.plot([cx, cx + TREE_STUB], [mid, mid], color=TREE_LINE, linewidth=0.8)
            name_x = cx + TREE_STUB + 0.05
        ax.text(
            name_x,
            mid,
            name,
            ha="left",
            va="center",
            fontsize=10.5,
            family="monospace",
            fontweight="bold" if is_dir else "normal",
        )
        if comment:
            ax.text(x0 + comment_offset, mid, comment, ha="left", va="center", fontsize=10, color="#444444")
    save(fig, "fig-project-layout")


def main():
    flat_figure("fig-agent", "Agent", ["1.1 Claude, Copilot etc", "1.2 CAP Agent", "1.3 LangGraph App"], width=8.6)
    flat_figure("fig-cap-mcp", "CAP MCP", ["2.1 Describe", "2.2 Query", "2.3 Execute"], width=7.6)
    rap_endpoint_figure()
    project_layout_figure()
    grouping_figure(
        "fig-group-four",
        [(f"MCP_{i + 1}", [f"RAP_{'ABCD'[i]}"]) for i in range(4)],
        container_w=2.0,
        gap=0.3,
    )
    grouping_figure(
        "fig-group-two",
        [("MCP_1", ["RAP_A", "RAP_B"]), ("MCP_2", ["RAP_C", "RAP_D"])],
        container_w=3.8,
        gap=0.4,
    )
    grouping_figure(
        "fig-group-one",
        [("MCP_1", ["RAP_A", "RAP_B", "RAP_C", "RAP_D"])],
        container_w=8.5,
        gap=0,
    )


if __name__ == "__main__":
    main()
