"""Turns the pages of out/draw.pdf into 10.png, 11.png and 12.png (transparent outside the rounded tile).

Run:  python design/logo/topng.py design/logo/out
"""

import sys
from pathlib import Path

import pypdfium2 as pdfium
from PIL import Image

folder = Path(sys.argv[1])
for number, page in enumerate(pdfium.PdfDocument(folder / "draw.pdf"), start=10):
    picture = page.render(scale=1024 / page.get_width(), fill_color=(0, 0, 0, 0)).to_pil()
    picture.resize((512, 512), Image.LANCZOS).save(folder / f"{number}.png")
