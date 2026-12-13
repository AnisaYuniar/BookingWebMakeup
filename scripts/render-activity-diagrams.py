"""Render Bab 4 Mermaid swimlanes with a visible title frame.

Requires Pillow, Playwright Chromium, and Mermaid CLI 12.2.0.
The CLI can be supplied with MERMAID_CLI or fetched by pinned npx.
"""

from __future__ import annotations

import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
DIAGRAMS = ROOT / "docs" / "diagrams"
OUTPUT = DIAGRAMS / "rendered"
SOURCES = (
    "02-act-uc1-jelajah",
    "03-act-uc2-auth",
    "04-act-uc3-booking",
    "04b-act-uc3-booking-lanjutan",
    "05-act-uc4-pembayaran",
    "06-act-uc5-tracking-panel",
    "07-act-uc6-verifikasi-admin",
    "08-act-uc7-manajemen-admin",
)


def _font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for name in ("arial.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def _title(source: Path) -> str:
    match = re.search(
        r"^\s*accTitle:\s*(.+)$", source.read_text(encoding="utf-8"), re.M
    )
    if match is None:
        raise ValueError(f"No accTitle in {source}")
    return match.group(1).strip()


def _add_title_frame(raw: Path, destination: Path, title: str) -> None:
    diagram = Image.open(raw).convert("RGB")
    width, height = diagram.size
    header = max(112, round(width * 0.07))
    image = Image.new("RGB", (width, height + header), "white")
    image.paste(diagram, (0, header))
    draw = ImageDraw.Draw(image)

    font_size = max(32, round(width * 0.022))
    font = _font(font_size)
    while draw.textbbox((0, 0), title, font=font)[2] > width - 100 and font_size > 28:
        font_size -= 2
        font = _font(font_size)

    title_width = draw.textbbox((0, 0), title, font=font)[2]
    tab_width = min(width - 40, title_width + 90)
    stroke = max(2, round(width / 1200))
    draw.rectangle(
        (stroke, stroke, width - stroke - 1, height + header - stroke - 1),
        outline="#222222",
        width=stroke,
    )
    draw.polygon(
        ((25, 0), (tab_width, 0), (tab_width - 30, header - 20), (25, header - 20)),
        fill="white",
        outline="#222222",
        width=stroke,
    )
    draw.text((45, (header - 20 - font_size) // 2), title, fill="#111111", font=font)
    image.save(destination, dpi=(300, 300))


def main() -> None:
    node = shutil.which("node")
    if node is None:
        raise RuntimeError("Node.js is required")
    chromium = subprocess.check_output(
        [node, "-e", "console.log(require('playwright').chromium.executablePath())"],
        cwd=ROOT,
        text=True,
    ).strip()
    if not Path(chromium).is_file():
        raise RuntimeError(
            "Playwright Chromium is missing; run npx playwright install chromium"
        )

    cli_override = os.environ.get("MERMAID_CLI")
    if cli_override:
        command = [cli_override]
    else:
        npx = shutil.which("npx")
        if npx is None:
            raise RuntimeError("npx is required")
        command = [npx, "--yes", "--package", "@mermaid-js/mermaid-cli@12.2.0", "mmdc"]

    OUTPUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="booking-mermaid-") as temp:
        temp_dir = Path(temp)
        puppeteer_config = temp_dir / "puppeteer.json"
        puppeteer_config.write_text(
            json.dumps(
                {
                    "executablePath": chromium,
                    "headless": True,
                    "args": ["--no-sandbox"],
                }
            ),
            encoding="utf-8",
        )
        for stem in SOURCES:
            source = DIAGRAMS / f"{stem}.mmd"
            raw = temp_dir / f"{stem}.png"
            subprocess.run(
                [
                    *command,
                    "-p",
                    str(puppeteer_config),
                    "-i",
                    str(source),
                    "-o",
                    str(raw),
                    "-b",
                    "white",
                    "--size",
                    "2400",
                ],
                cwd=ROOT,
                check=True,
            )
            destination = OUTPUT / f"{stem}.png"
            _add_title_frame(raw, destination, _title(source))
            print(destination.relative_to(ROOT))


if __name__ == "__main__":
    main()
