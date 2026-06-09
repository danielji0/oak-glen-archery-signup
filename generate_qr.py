#!/usr/bin/env python3
"""
Generate the Oak Glen Archery sign-up QR code.

Usage:
    python3 generate_qr.py https://oakglenarchery.netlify.app

The QR is themed in Oak Glen forest-green and saved as:
    qr/oak-glen-archery-qr.png   (for screens / printing)

Print it big, tape it up at the range, and campers scan it.
"""
import sys
import os
import qrcode
from qrcode.constants import ERROR_CORRECT_H

FOREST = (46, 74, 52)     # #2e4a34
CREAM = (246, 241, 231)   # #f6f1e7

DEFAULT_URL = "https://REPLACE-WITH-YOUR-DEPLOYED-URL.example.com"


def main():
    url = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_URL
    if url == DEFAULT_URL:
        print("⚠  No URL given — using a placeholder.")
        print("   Re-run with your real site, e.g.:")
        print("   python3 generate_qr.py https://oakglenarchery.netlify.app\n")

    qr = qrcode.QRCode(
        version=None,
        error_correction=ERROR_CORRECT_H,  # high — survives a little print smudging
        box_size=18,
        border=3,
    )
    qr.add_data(url)
    qr.make(fit=True)

    img = qr.make_image(fill_color=FOREST, back_color=CREAM).convert("RGB")

    out_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "qr")
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "oak-glen-archery-qr.png")
    img.save(out_path)

    print(f"✅ QR code saved to: {out_path}")
    print(f"   Encodes: {url}")
    print(f"   Size: {img.size[0]}×{img.size[1]} px")


if __name__ == "__main__":
    main()
