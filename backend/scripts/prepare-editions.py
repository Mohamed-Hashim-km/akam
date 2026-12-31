#!/usr/bin/env python3
"""
Prepares magazine edition PDFs from wetransfer_akam-masika-pdf_2026-12-30_0956/
into prepared-editions/ with:
  - compressed PDFs (ALL pages preserved and verified)
  - cropped front-cover JPEGs (right half of 2-page landscape cover spreads,
    full page 1 for portrait PDFs)
  - manifest.json used by POST /api/editorial/editions/seed-item

Usage:
  python3 backend/scripts/prepare-editions.py
  python3 backend/scripts/prepare-editions.py --source wetransfer_akam-masika-pdf_2026-12-30_0956 --out prepared-editions --workers 4
"""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SOURCE = REPO_ROOT / "wetransfer_akam-masika-pdf_2026-12-30_0956"
DEFAULT_OUT = REPO_ROOT / "prepared-editions"

# Verified directly from the RNI header lines printed on the back cover of each PDF
EXPLICIT_TITLES: dict[str, str] = {
    "Akam April Cover.pdf": "Akam April 2015 Cover",
    "Akam April-Cover.pdf": "Akam April 2016 Cover",
    "Akam July Cover.pdf": "Akam July 2015 Cover",
    "Akam July-Cover.pdf": "Akam July 2016 Cover",
    "Akam June Cover.pdf": "Akam June 2015 Cover",
    "Akam June-Cover.pdf": "Akam June 2016 Cover",
    "Akam March Cover.pdf": "Akam March 2015 Cover",
    "Akam March-Cover.pdf": "Akam March 2016 Cover",
    "Akam May Cover.pdf": "Akam May 2015 Cover",
    "Akam May-Cover.pdf": "Akam May 2016 Cover",
    "Akam-Cover.pdf": "Akam February 2016 Cover",
    "Akam-October Cover-Final.pdf": "Akam October 2015 Cover",
    "Akam December-Cover.pdf": "Akam December 2016 Cover",
    "Akam October-Cover.pdf": "Akam October 2016 Cover",
}

MONTH_NUM = {
    "jan": 1, "january": 1,
    "feb": 2, "february": 2,
    "mar": 3, "march": 3,
    "apr": 4, "april": 4,
    "may": 5,
    "jun": 6, "june": 6,
    "jul": 7, "july": 7,
    "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "dec": 12, "december": 12,
    "vishu": 4,
    "onappathippu": 9,
}

# Print-spread trim box inside the standard 1190.55 x 841.89 pt A3 landscape sheet.
# Individual PDFs can vary slightly; fallback defaults match measured crop bounds.
MAX_PDF_BYTES_SOFT = 25 * 1024 * 1024   # Trigger raster compression above 25 MB
MAX_PDF_BYTES_HARD = 48 * 1024 * 1024   # Must stay under backend 50 MB upload cap
MAX_COVER_WIDTH = 900
COVER_JPEG_QUALITY = 86


def clean_title(filename: str) -> str:
    if filename in EXPLICIT_TITLES:
        return EXPLICIT_TITLES[filename]
    base = re.sub(r"\.pdf$", "", filename, flags=re.IGNORECASE)
    # Insert space between month/word and 4-digit year (e.g. April2017 -> April 2017, 2015Cover -> 2015 Cover)
    base = re.sub(r"([A-Za-z])(\d{4})", r"\1 \2", base)
    base = re.sub(r"(\d{4})([A-Za-z])", r"\1 \2", base)
    base = re.sub(r"[-_]+", " ", base)
    base = re.sub(r"\s+", " ", base).strip()
    return base


def slugify(text: str) -> str:
    s = text.lower()
    s = re.sub(r"&", "and", s)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "edition"


def sort_key_for_title(title: str) -> tuple[int, int, int, str]:
    """Sort newest year/month first; cover files right beside their issue."""
    lower = title.lower()
    year_match = re.search(r"\b(20\d{2})\b", lower)
    year = int(year_match.group(1)) if year_match else 0
    month = 0
    for token in re.findall(r"[a-z]+", lower):
        if token in MONTH_NUM:
            month = MONTH_NUM[token]
            break
    is_cover = 0 if "cover" in lower else 1
    return (-year, -month, is_cover, lower)


def get_pdf_info(pdf_path: Path) -> tuple[int, float, float]:
    """Returns (page_count, width_pt, height_pt) for page 1."""
    cmd = [
        "gs", "-q", "-dNODISPLAY", "-dNOSAFER", "-c",
        f"({pdf_path.as_posix()}) (r) file runpdfbegin pdfpagecount = 1 pdfgetpage /MediaBox get == quit",
    ]
    out = subprocess.check_output(cmd, stderr=subprocess.DEVNULL, timeout=30).decode("latin1").strip().splitlines()
    page_count = int(out[0].strip())
    mbox = [float(x) for x in out[1].strip().strip("[]").split()]
    width_pt = abs(mbox[2] - mbox[0])
    height_pt = abs(mbox[3] - mbox[1])
    return page_count, width_pt, height_pt


def is_image_blank_white(img: Image.Image) -> bool:
    small = img.convert("L").resize((120, 120))
    lo, _hi = small.getextrema()
    return lo >= 253


def detect_spread_front_cover_box(img: Image.Image) -> tuple[int, int, int, int]:
    """
    Given a rendered landscape 2-page cover spread [Back Cover | Front Cover]
    with outer white print margins + thin crop marks, return the tight crop box
    for the RIGHT half (front cover) with crop marks and white borders removed.
    """
    w, h = img.size
    gray = img.convert("L")
    # Downsample slightly for fast robust edge detection, ignore 1px crop marks
    sw = max(1, w // 2)
    sh = max(1, h // 2)
    small = gray.resize((sw, sh), Image.Resampling.BILINEAR)
    raw = small.tobytes()

    def row_ink_frac(y: int, x0: int, x1: int) -> float:
        offset = y * sw
        dark = 0
        for x in range(x0, x1):
            if raw[offset + x] < 248:
                dark += 1
        return dark / max(1, x1 - x0)

    def col_ink_frac(x: int, y0: int, y1: int) -> float:
        dark = 0
        for y in range(y0, y1):
            if raw[y * sw + x] < 248:
                dark += 1
        return dark / max(1, y1 - y0)

    # Ignore outermost 2% where registration/crop marks live
    pad_x = int(sw * 0.02)
    pad_y = int(sh * 0.02)

    # Find top/bottom across the full spread so white-background front covers
    # are anchored to the back cover's exact top/bottom trim line.
    ys = [y for y in range(pad_y, sh - pad_y) if row_ink_frac(y, pad_x, sw - pad_x) > 0.06]
    if ys:
        sy0, sy1 = min(ys), max(ys)
    else:
        sy0, sy1 = int(sh * 0.046), int(sh * 0.952)

    # Find left/right edges of the spread artwork within [sy0, sy1]
    xs = [x for x in range(pad_x, sw - pad_x) if col_ink_frac(x, sy0, sy1) > 0.06]
    if xs:
        sx0, sx1 = min(xs), max(xs)
    else:
        sx0, sx1 = int(sw * 0.05), int(sw * 0.95)

    # Standard A3 cover sheet geometry safeguard: every Akam spread is
    # 1190.55 x 841.89 pt containing two ~530 x 751 pt covers side by side.
    # Clamp outer detection to sensible bounds so bleed marks never stretch it
    # and pure-white cover edges never shrink it excessively.
    expected_y0 = int(sh * 0.048)   # ~40 pt on 842 pt sheet
    expected_y1 = int(sh * 0.952)   # ~801 pt on 842 pt sheet
    expected_x0 = int(sw * 0.048)   # ~57 pt on 1191 pt sheet
    expected_x1 = int(sw * 0.952)   # ~1133 pt on 1191 pt sheet

    # Use detected edge if close to expected page bounds; otherwise fall back to expected edge
    if abs(sy0 - expected_y0) > int(sh * 0.03):
        sy0 = expected_y0
    if abs(sy1 - expected_y1) > int(sh * 0.03):
        sy1 = expected_y1
    if abs(sx0 - expected_x0) > int(sw * 0.03):
        sx0 = expected_x0
    if abs(sx1 - expected_x1) > int(sw * 0.03):
        sx1 = expected_x1

    # Seam between back cover (left) and front cover (right)
    # In this Akam A3 template, check around the midpoint (sx0+sx1)//2 for a sharp vertical color jump
    mid = (sx0 + sx1) // 2
    rgb_small = img.convert("RGB").resize((sw, sh), Image.Resampling.BILINEAR)
    rgb = rgb_small.load()
    best_seam = mid
    best_score = -1.0
    search_lo = max(sx0 + 10, int(sw * 0.48))
    search_hi = min(sx1 - 10, int(sw * 0.52))
    sample_ys = range(sy0 + 8, sy1 - 8, 4)
    for x in range(search_lo, search_hi + 1):
        diff = 0.0
        for y in sample_ys:
            p1 = rgb[x - 1, y]
            p2 = rgb[x + 1, y]
            diff += abs(p1[0] - p2[0]) + abs(p1[1] - p2[1]) + abs(p1[2] - p2[2])
        avg = diff / max(1, len(list(sample_ys)))
        if avg > best_score:
            best_score = avg
            best_seam = x

    # Require a clear edge discontinuity; otherwise use geometric midpoint
    seam_sx = best_seam if best_score > 60 else mid

    scale_x = w / sw
    scale_y = h / sh
    left = int(round(seam_sx * scale_x))
    top = int(round(sy0 * scale_y))
    right = int(round(sx1 * scale_x))
    bottom = int(round(sy1 * scale_y))

    # Trim 2 px inside seam & edges to prevent any 1 px back-cover bleed or trim line
    inset = max(2, int(w * 0.0015))
    left = min(max(0, left + inset), w - 10)
    top = min(max(0, top + inset), h - 10)
    right = max(left + 10, min(w, right - inset))
    bottom = max(top + 10, min(h, bottom - inset))
    return (left, top, right, bottom)


def render_cover_image(pdf_path: Path, cover_out: Path, is_spread: bool) -> bool:
    """
    Renders page 1 at 150 DPI, crops right half (front cover) for landscape spreads,
    resizes to max width MAX_COVER_WIDTH, saves progressive JPEG.
    Returns False if the PDF renders completely blank.
    """
    with tempfile.TemporaryDirectory() as td:
        tmp_png = Path(td) / "p1.png"
        subprocess.run(
            [
                "gs", "-q", "-dNOPAUSE", "-dBATCH",
                "-sDEVICE=png16m", "-r150",
                "-dFirstPage=1", "-dLastPage=1",
                f"-sOutputFile={tmp_png.as_posix()}",
                pdf_path.as_posix(),
            ],
            check=True,
            stderr=subprocess.DEVNULL,
            timeout=120,
        )
        img = Image.open(tmp_png).convert("RGB")
        if is_image_blank_white(img):
            return False

        if is_spread:
            box = detect_spread_front_cover_box(img)
            img = img.crop(box)

        if img.width > MAX_COVER_WIDTH:
            new_h = int(round(img.height * (MAX_COVER_WIDTH / img.width)))
            img = img.resize((MAX_COVER_WIDTH, new_h), Image.Resampling.LANCZOS)

        img.save(cover_out, "JPEG", quality=COVER_JPEG_QUALITY, optimize=True, progressive=True)
    return True


def write_jpeg_pdf(jpeg_paths: list[Path], out_pdf: Path, width_pt: float, height_pt: float) -> None:
    """
    Zero-reencoding pure-Python PDF builder that embeds JPEG streams directly as
    /DCTDecode XObjects, one page per JPEG, preserving exact MediaBox dimensions.
    """
    objects: list[bytes] = []

    def add_obj(body: bytes) -> int:
        objects.append(body)
        return len(objects)  # 1-indexed object number

    # Reserve object 1 (Catalog) and 2 (Pages)
    add_obj(b"")
    add_obj(b"")

    page_obj_nums: list[int] = []
    w_str = f"{width_pt:.3f}"
    h_str = f"{height_pt:.3f}"

    for jp in jpeg_paths:
        data = jp.read_bytes()
        with Image.open(jp) as im:
            iw, ih = im.size
        img_header = (
            f"<< /Type /XObject /Subtype /Image /Width {iw} /Height {ih} "
            f"/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length {len(data)} >>\n"
            f"stream\n"
        ).encode("ascii")
        img_obj = add_obj(img_header + data + b"\nendstream")

        content_bytes = f"q {w_str} 0 0 {h_str} 0 0 cm /Im0 Do Q\n".encode("ascii")
        content_obj = add_obj(
            f"<< /Length {len(content_bytes)} >>\nstream\n".encode("ascii")
            + content_bytes
            + b"endstream"
        )

        page_obj = add_obj(
            (
                f"<< /Type /Page /Parent 2 0 R "
                f"/MediaBox [0 0 {w_str} {h_str}] "
                f"/Resources << /XObject << /Im0 {img_obj} 0 R >> >> "
                f"/Contents {content_obj} 0 R >>"
            ).encode("ascii")
        )
        page_obj_nums.append(page_obj)

    kids = " ".join(f"{n} 0 R" for n in page_obj_nums)
    objects[0] = b"<< /Type /Catalog /Pages 2 0 R >>"
    objects[1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_obj_nums)} >>".encode("ascii")

    offsets: list[int] = [0]
    with open(out_pdf, "wb") as f:
        f.write(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
        for idx, body in enumerate(objects, start=1):
            offsets.append(f.tell())
            f.write(f"{idx} 0 obj\n".encode("ascii"))
            f.write(body)
            f.write(b"\nendobj\n")
        xref_offset = f.tell()
        f.write(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
        f.write(b"0000000000 65535 f \n")
        for off in offsets[1:]:
            f.write(f"{off:010d} 00000 n \n".encode("ascii"))
        f.write(
            f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n".encode("ascii")
        )


def compress_pdf_keep_all_pages(
    src_pdf: Path, dst_pdf: Path, orig_pages: int, width_pt: float, height_pt: float
) -> tuple[int, str]:
    """
    Compresses src_pdf to dst_pdf while strictly preserving ALL pages.
    1. Tries Ghostscript pdfwrite (/ebook).
    2. If result is still > MAX_PDF_BYTES_SOFT (e.g. vector-outlined 2015-2016 files),
       rasterizes every page cleanly at crisp JPEG DPI (140 -> 120 -> 100) and
       assembles a zero-reencoding DCTDecode PDF preserving exact page size & count.
    """
    orig_size = src_pdf.stat().st_size

    with tempfile.TemporaryDirectory() as td:
        tmp_ebook = Path(td) / "ebook.pdf"
        ebook_ok = False
        try:
            subprocess.run(
                [
                    "gs", "-sDEVICE=pdfwrite", "-dCompatibilityLevel=1.4",
                    "-dPDFSETTINGS=/ebook",
                    "-dNOPAUSE", "-dQUIET", "-dBATCH",
                    f"-sOutputFile={tmp_ebook.as_posix()}",
                    src_pdf.as_posix(),
                ],
                check=True,
                stderr=subprocess.DEVNULL,
                timeout=300,
            )
            new_pages, _, _ = get_pdf_info(tmp_ebook)
            if new_pages == orig_pages and tmp_ebook.stat().st_size > 0:
                ebook_ok = True
        except Exception:
            ebook_ok = False

        # Pick best candidate so far
        best_path = tmp_ebook if (ebook_ok and tmp_ebook.stat().st_size < orig_size) else src_pdf
        method = "gs-ebook" if best_path == tmp_ebook else "original"

        # If still over the soft target, rasterize all pages to crisp JPEG PDF
        if best_path.stat().st_size > MAX_PDF_BYTES_SOFT:
            for dpi, jpegq in [(135, 76), (115, 72), (96, 68)]:
                page_dir = Path(td) / f"pages_{dpi}"
                page_dir.mkdir(exist_ok=True)
                pattern = (page_dir / "page_%04d.jpg").as_posix()
                subprocess.run(
                    [
                        "gs", "-q", "-dNOPAUSE", "-dBATCH",
                        "-sDEVICE=jpeg", f"-dJPEGQ={jpegq}", f"-r{dpi}",
                        f"-sOutputFile={pattern}",
                        src_pdf.as_posix(),
                    ],
                    check=True,
                    stderr=subprocess.DEVNULL,
                    timeout=300,
                )
                jpegs = sorted(page_dir.glob("page_*.jpg"))
                if len(jpegs) != orig_pages:
                    continue
                tmp_raster = Path(td) / f"raster_{dpi}.pdf"
                write_jpeg_pdf(jpegs, tmp_raster, width_pt, height_pt)
                r_pages, _, _ = get_pdf_info(tmp_raster)
                if r_pages == orig_pages and tmp_raster.stat().st_size < best_path.stat().st_size:
                    best_path = tmp_raster
                    method = f"raster-{dpi}dpi-q{jpegq}"
                if best_path.stat().st_size <= MAX_PDF_BYTES_HARD:
                    break

        shutil.copy2(best_path, dst_pdf)

    final_pages, _, _ = get_pdf_info(dst_pdf)
    if final_pages != orig_pages:
        raise RuntimeError(f"Page count mismatch for {src_pdf.name}: {orig_pages} -> {final_pages}")
    return final_pages, method


def process_one(task: dict) -> dict:
    src_pdf = Path(task["sourcePath"])
    pdf_out = Path(task["pdfOut"])
    cover_out = Path(task["coverOut"])
    force = task["force"]

    orig_size = src_pdf.stat().st_size
    orig_pages, width_pt, height_pt = get_pdf_info(src_pdf)
    is_spread = width_pt > height_pt

    if not force and pdf_out.exists() and cover_out.exists():
        out_pages, _, _ = get_pdf_info(pdf_out)
        if out_pages == orig_pages and pdf_out.stat().st_size <= MAX_PDF_BYTES_HARD:
            return {
                "skipped": False,
                "cached": True,
                "sourceFile": task["sourceFile"],
                "title": task["title"],
                "slug": task["slug"],
                "pdfFile": f"pdfs/{pdf_out.name}",
                "coverFile": f"covers/{cover_out.name}",
                "pageCount": out_pages,
                "originalSizeBytes": orig_size,
                "compressedSizeBytes": pdf_out.stat().st_size,
                "isSpread": is_spread,
                "sortOrder": task["sortOrder"],
                "method": "cached",
            }

    # Check cover first so blank PDFs are skipped immediately without wasting time compressing
    ok = render_cover_image(src_pdf, cover_out, is_spread)
    if not ok:
        if pdf_out.exists():
            pdf_out.unlink()
        if cover_out.exists():
            cover_out.unlink()
        return {
            "skipped": True,
            "sourceFile": task["sourceFile"],
            "reason": "Rendered page 1 is blank white (empty PDF content stream)",
        }

    final_pages, method = compress_pdf_keep_all_pages(src_pdf, pdf_out, orig_pages, width_pt, height_pt)
    compressed_size = pdf_out.stat().st_size

    if compressed_size > MAX_PDF_BYTES_HARD:
        raise RuntimeError(
            f"{src_pdf.name} is still {compressed_size / (1024*1024):.1f} MB after compression (> 48 MB limit)"
        )

    return {
        "skipped": False,
        "cached": False,
        "sourceFile": task["sourceFile"],
        "title": task["title"],
        "slug": task["slug"],
        "pdfFile": f"pdfs/{pdf_out.name}",
        "coverFile": f"covers/{cover_out.name}",
        "pageCount": final_pages,
        "originalSizeBytes": orig_size,
        "compressedSizeBytes": compressed_size,
        "isSpread": is_spread,
        "sortOrder": task["sortOrder"],
        "method": method,
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--covers-only", action="store_true")
    args = parser.parse_args()

    source_dir: Path = args.source.resolve()
    out_dir: Path = args.out.resolve()
    pdfs_dir = out_dir / "pdfs"
    covers_dir = out_dir / "covers"
    pdfs_dir.mkdir(parents=True, exist_ok=True)
    covers_dir.mkdir(parents=True, exist_ok=True)

    pdf_files = sorted(f for f in os.listdir(source_dir) if f.lower().endswith(".pdf"))
    if not pdf_files:
        print(f"No PDFs found in {source_dir}", file=sys.stderr)
        return 1

    # Build unique titles + slugs and assign sortOrder starting at 100 (after existing sortOrder=0 editions)
    raw_items = []
    seen_titles: set[str] = set()
    seen_slugs: set[str] = set()
    for fname in pdf_files:
        title = clean_title(fname)
        if title.lower() in seen_titles:
            suffix = 2
            while f"{title} ({suffix})".lower() in seen_titles:
                suffix += 1
            title = f"{title} ({suffix})"
        seen_titles.add(title.lower())

        slug = slugify(title)
        if slug in seen_slugs:
            suffix = 2
            while f"{slug}-{suffix}" in seen_slugs:
                suffix += 1
            slug = f"{slug}-{suffix}"
        seen_slugs.add(slug)

        raw_items.append((fname, title, slug))

    raw_items.sort(key=lambda item: sort_key_for_title(item[1]))

    tasks = []
    for idx, (fname, title, slug) in enumerate(raw_items):
        tasks.append({
            "sourceFile": fname,
            "sourcePath": str(source_dir / fname),
            "title": title,
            "slug": slug,
            "pdfOut": str(pdfs_dir / f"{slug}.pdf"),
            "coverOut": str(covers_dir / f"{slug}.jpg"),
            "sortOrder": 100 + idx * 10,
            "force": args.force,
        })

    if args.covers_only:
        print(f"Rendering covers only for {len(tasks)} PDFs...")
        skipped = []
        done = 0
        for t in tasks:
            _, w, h = get_pdf_info(Path(t["sourcePath"]))
            ok = render_cover_image(Path(t["sourcePath"]), Path(t["coverOut"]), w > h)
            if ok:
                done += 1
            else:
                skipped.append(t["sourceFile"])
        print(f"Covers rendered: {done}, skipped blank: {skipped}")
        return 0

    print(f"Preparing {len(tasks)} PDFs from {source_dir} -> {out_dir} (workers={args.workers})...")
    items = []
    skipped = []
    errors = []

    with concurrent.futures.ProcessPoolExecutor(max_workers=args.workers) as pool:
        future_map = {pool.submit(process_one, t): t for t in tasks}
        for i, fut in enumerate(concurrent.futures.as_completed(future_map), start=1):
            t = future_map[fut]
            try:
                res = fut.result()
                if res.get("skipped"):
                    skipped.append(res)
                    print(f"[{i:2d}/{len(tasks)}] SKIP  {t['sourceFile']}: {res['reason']}")
                else:
                    items.append(res)
                    orig_mb = res["originalSizeBytes"] / (1024 * 1024)
                    comp_mb = res["compressedSizeBytes"] / (1024 * 1024)
                    pct = 100 * comp_mb / max(0.001, orig_mb)
                    print(
                        f"[{i:2d}/{len(tasks)}] OK    {res['pageCount']:3d}p  "
                        f"{orig_mb:6.1f}MB -> {comp_mb:5.1f}MB ({pct:4.0f}%)  "
                        f"[{res['method']}]  {res['title']}"
                    )
            except Exception as exc:
                errors.append({"sourceFile": t["sourceFile"], "error": str(exc)})
                print(f"[{i:2d}/{len(tasks)}] FAIL  {t['sourceFile']}: {exc}", file=sys.stderr)

    items.sort(key=lambda x: x["sortOrder"])
    manifest = {
        "sourceDir": source_dir.name,
        "generatedCount": len(items),
        "skipped": skipped,
        "items": [
            {
                "sourceFile": it["sourceFile"],
                "title": it["title"],
                "slug": it["slug"],
                "pdfFile": it["pdfFile"],
                "coverFile": it["coverFile"],
                "pageCount": it["pageCount"],
                "originalSizeBytes": it["originalSizeBytes"],
                "compressedSizeBytes": it["compressedSizeBytes"],
                "isSpread": it["isSpread"],
                "sortOrder": it["sortOrder"],
            }
            for it in items
        ],
    }

    manifest_path = out_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    total_orig = sum(it["originalSizeBytes"] for it in items) / (1024 * 1024)
    total_comp = sum(it["compressedSizeBytes"] for it in items) / (1024 * 1024)
    print(
        f"\nDone! Prepared {len(items)} editions ({len(skipped)} skipped, {len(errors)} failed).\n"
        f"Total PDF size: {total_orig:.1f} MB -> {total_comp:.1f} MB ({100 * total_comp / max(1, total_orig):.1f}%)\n"
        f"Manifest: {manifest_path}"
    )
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
