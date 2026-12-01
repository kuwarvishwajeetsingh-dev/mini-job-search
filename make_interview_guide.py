"""Turn INTERVIEW_GUIDE.md into a small, dependency-free PDF handout."""
from pathlib import Path
import re
import textwrap

SOURCE = Path(__file__).with_name("INTERVIEW_GUIDE.md")
OUTPUT = Path(__file__).with_name("Mini_Job_Search_Interview_Guide.pdf")
WIDTH, HEIGHT = 595, 842  # A4 points
LEFT, RIGHT, TOP, BOTTOM = 52, 52, 766, 54
BODY_WIDTH = WIDTH - LEFT - RIGHT


def pdf_text(value: str) -> bytes:
    """Escape a Windows-1252 string for a PDF literal string."""
    raw = value.encode("cp1252", errors="replace")
    escaped = bytearray(b"(")
    for byte in raw:
        if byte in (40, 41, 92):
            escaped.append(92)
        if byte < 32 or byte > 126:
            escaped.extend(f"\\{byte:03o}".encode("ascii"))
        else:
            escaped.append(byte)
    escaped.append(41)
    return bytes(escaped)


def make_blocks(markdown: str) -> list[tuple[str, str]]:
    """Read the small Markdown subset used by this guide."""
    blocks: list[tuple[str, str]] = []
    code = False
    paragraph: list[str] = []

    def flush() -> None:
        if paragraph:
            blocks.append(("body", " ".join(paragraph)))
            paragraph.clear()

    for raw in markdown.splitlines():
        line = raw.strip()
        if line.startswith("```"):
            flush()
            code = not code
            continue
        if code:
            blocks.append(("code", line.replace("`", "")))
        elif not line:
            flush()
        elif line.startswith("# "):
            flush()
            blocks.append(("title", line[2:]))
        elif line.startswith("## "):
            flush()
            blocks.append(("section", line[3:]))
        elif line.startswith("### "):
            flush()
            blocks.append(("subsection", line[4:]))
        elif line.startswith("- "):
            flush()
            blocks.append(("bullet", line[2:].replace("**", "").replace("`", "")))
        else:
            paragraph.append(line.replace("**", "").replace("`", ""))
    flush()
    return blocks


def layout_pages(blocks: list[tuple[str, str]]) -> list[list[tuple[str, str]]]:
    """Wrap text and move blocks to a new page before they run into the footer."""
    pages: list[list[tuple[str, str]]] = [[]]
    used = 0
    styles = {"title": (25, 32), "section": (16, 22),
              "subsection": (12, 17), "body": (10, 14),
              "bullet": (10, 14), "code": (9, 13)}
    for kind, value in blocks:
        size, leading = styles[kind]
        chars = int(BODY_WIDTH / (size * (0.61 if kind in ("title", "section") else 0.53)))
        prefix = "" if kind == "bullet" else ""
        indent = "   " if kind == "bullet" else ""
        wrapped = textwrap.wrap(value, width=max(20, chars - len(prefix)),
                                break_long_words=True, break_on_hyphens=False) or [""]
        lines = [prefix + wrapped[0]] + [indent + line for line in wrapped[1:]]
        block_height = len(lines) * leading + (12 if kind in ("section", "subsection") else 7)
        if used + block_height > TOP - BOTTOM and pages[-1]:
            pages.append([])
            used = 0
        pages[-1].extend((kind, line) for line in lines)
        pages[-1].append(("space", ""))
        used += block_height
    return pages


def stream_for_page(lines: list[tuple[str, str]], page_number: int) -> bytes:
    """Draw one page using built-in PDF fonts, colors, and simple spacing."""
    commands = [b"q", b"0.10 0.38 0.55 rg", b"0 822 595 20 re f", b"Q"]
    if page_number > 1:
        commands.extend([b"BT /F1 8 Tf 1 0 0 1 52 801 Tm (MINI JOB SEARCH  |  INTERVIEW GUIDE) Tj ET"])
    y = TOP
    first_title = page_number == 1
    for kind, value in lines:
        if kind == "space":
            y -= 5
            continue
        if kind == "title":
            font, size, color, leading = "F2", 25, "0.10 0.25 0.38", 32
        elif kind == "section":
            y -= 5
            font, size, color, leading = "F2", 16, "0.05 0.38 0.53", 22
        elif kind == "subsection":
            font, size, color, leading = "F2", 12, "0.12 0.28 0.38", 17
        elif kind == "code":
            font, size, color, leading = "F3", 9, "0.18 0.24 0.28", 13
            commands.extend([b"0.94 0.96 0.97 rg", f"{LEFT-5} {y-3} {BODY_WIDTH+10} 15 re f".encode("ascii")])
        else:
            font, size, color, leading = "F1", 10, "0.16 0.19 0.22", 14
            if kind == "bullet":
                commands.extend([b"0.12 0.53 0.62 rg", f"{LEFT+2} {y+2} 3 3 re f".encode("ascii")])
        if first_title and kind == "title":
            y -= 8
        commands.extend([color.encode("ascii") + b" rg", b"BT", f"/{font} {size} Tf".encode("ascii"),
                         f"1 0 0 1 {LEFT} {y} Tm ".encode("ascii") + pdf_text(value), b" Tj ET"])
        y -= leading
        if kind == "title":
            y -= 8
            first_title = False
    commands.extend([b"0.82 0.87 0.89 RG", b"0.5 w", b"52 42 m 543 42 l S",
                     b"0.38 0.45 0.49 rg", b"BT /F1 8 Tf",
                     f"1 0 0 1 52 27 Tm (Mini Job Search - interview prep) Tj 1 0 0 1 520 27 Tm ({page_number}) Tj ET".encode("ascii")])
    return b"\n".join(commands)


def build_pdf(pages: list[list[tuple[str, str]]]) -> bytes:
    """Assemble a valid PDF file with Helvetica and Courier built-in fonts."""
    objects: list[bytes] = [b""]
    objects.extend([b"<< /Type /Catalog /Pages 2 0 R >>", b""])
    objects.extend([b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
                    b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
                    b"<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>"])
    page_ids: list[int] = []
    for number, page_lines in enumerate(pages, start=1):
        content = stream_for_page(page_lines, number)
        page_id = len(objects)
        content_id = page_id + 1
        page_ids.append(page_id)
        objects.append(f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {WIDTH} {HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents {content_id} 0 R >>".encode("ascii"))
        objects.append(f"<< /Length {len(content)} >>\nstream\n".encode("ascii") + content + b"\nendstream")
    kids = " ".join(f"{page_id} 0 R" for page_id in page_ids)
    objects[2] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>".encode("ascii")
    data = bytearray(b"%PDF-1.4\n%MiniJobSearch\n")
    offsets = [0]
    for number, obj in enumerate(objects[1:], start=1):
        offsets.append(len(data))
        data.extend(f"{number} 0 obj\n".encode("ascii") + obj + b"\nendobj\n")
    xref = len(data)
    data.extend(f"xref\n0 {len(objects)}\n0000000000 65535 f \n".encode("ascii"))
    for offset in offsets[1:]:
        data.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
    data.extend(f"trailer\n<< /Size {len(objects)} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode("ascii"))
    return bytes(data)


def main() -> None:
    """Build the PDF beside its editable Markdown source."""
    blocks = make_blocks(SOURCE.read_text(encoding="utf-8"))
    OUTPUT.write_bytes(build_pdf(layout_pages(blocks)))
    print(f"Created {OUTPUT.name}")


if __name__ == "__main__":
    main()
