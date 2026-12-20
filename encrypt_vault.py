#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
encrypt_vault.py - Mã hóa ảnh album + lá thư thành thư mục `vault/` để đẩy lên GitHub Pages.

Cách chạy (Windows PowerShell, trong thư mục dự án):
    pip install cryptography
    python encrypt_vault.py
    python encrypt_vault.py --extra-passphrase     # thêm mật khẩu chữ-số dài (khuyên dùng)

Script KHÔNG chứa mật khẩu. Mật khẩu chỉ nhập lúc chạy (getpass, không hiện trên màn hình)
và không được ghi vào bất kỳ file/log nào.

Định dạng:
  KDF      : PBKDF2-HMAC-SHA256, 300000 vòng, salt ngẫu nhiên 16 byte  -> khóa AES-256
  File .enc: 12 byte IV ngẫu nhiên || ciphertext || 16 byte GCM tag   (khớp crypto.subtle.decrypt)
  Mật khẩu : "<6 chữ số>"  hoặc  "<6 chữ số>\\u0000<passphrase>" khi bật --extra-passphrase
"""
import argparse
import base64
import getpass
import json
import mimetypes
import os
import re
import secrets
import shutil
import sys
import unicodedata

try:
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
except ImportError:
    print("Thiếu thư viện 'cryptography'. Hãy cài bằng lệnh:\n    pip install cryptography")
    sys.exit(1)

ITERATIONS = 300_000
SALT_BYTES = 16
IV_BYTES = 12
LARGE_IMAGE_BYTES = int(1.5 * 1024 * 1024)
IMAGE_MIME = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}
MAX_PHOTOS_PER_PAGE = 3


def norm(name):
    """So khớp tên file không phụ thuộc kiểu chuẩn hóa Unicode (NFC/NFD) và hoa/thường."""
    return unicodedata.normalize("NFC", name).casefold()


def read_secret(prompt, from_stdin):
    if from_stdin:
        line = sys.stdin.readline()
        if line == "":
            sys.exit("Không đọc được mật khẩu từ stdin.")
        return line.rstrip("\r\n")
    return getpass.getpass(prompt)


def ask_code(from_stdin):
    while True:
        code = read_secret("Nhập mã két 6 chữ số: ", from_stdin)
        if not re.fullmatch(r"[0-9]{6}", code):
            if from_stdin:
                sys.exit("Mã két phải đúng 6 chữ số 0-9.")
            print("Mã két phải gồm đúng 6 chữ số 0-9. Thử lại.")
            continue
        again = read_secret("Nhập lại mã két để xác nhận: ", from_stdin)
        if again != code:
            if from_stdin:
                sys.exit("Hai lần nhập mã két không khớp.")
            print("Hai lần nhập không khớp. Thử lại.")
            continue
        return code


def ask_extra(from_stdin):
    while True:
        extra = read_secret("Nhập mật khẩu phụ (chữ-số, nên >= 10 ký tự): ", from_stdin)
        if len(extra) < 8:
            if from_stdin:
                sys.exit("Mật khẩu phụ phải từ 8 ký tự trở lên.")
            print("Mật khẩu phụ quá ngắn (tối thiểu 8 ký tự). Thử lại.")
            continue
        again = read_secret("Nhập lại mật khẩu phụ: ", from_stdin)
        if again != extra:
            if from_stdin:
                sys.exit("Hai lần nhập mật khẩu phụ không khớp.")
            print("Hai lần nhập không khớp. Thử lại.")
            continue
        return extra


def derive_key(secret_text, salt):
    kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITERATIONS)
    return kdf.derive(secret_text.encode("utf-8"))


def encrypt_blob(aes, data):
    iv = secrets.token_bytes(IV_BYTES)  # IV riêng, ngẫu nhiên cho TỪNG file
    return iv + aes.encrypt(iv, data, None)  # ciphertext || tag(16)


def load_json(path):
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def collect_images(src_dir, meta):
    """Trả về danh sách ảnh theo đúng thứ tự trang trong album_meta.json."""
    album_dir = os.path.join(src_dir, "album")
    if not os.path.isdir(album_dir):
        sys.exit(f"Không thấy thư mục {album_dir}")

    on_disk = {}
    for entry in sorted(os.listdir(album_dir)):
        full = os.path.join(album_dir, entry)
        ext = os.path.splitext(entry)[1].lower()
        if entry.startswith(".") or not os.path.isfile(full) or ext not in IMAGE_MIME:
            continue
        on_disk[norm(entry)] = entry

    images, used, missing = [], set(), []
    for page_index, page in enumerate(meta.get("pages", [])):
        photos = page.get("photos", [])
        if len(photos) > MAX_PHOTOS_PER_PAGE:
            sys.exit(f"Trang {page_index + 1} có {len(photos)} ảnh; tối đa {MAX_PHOTOS_PER_PAGE}.")
        for photo in photos:
            key = norm(photo["file"])
            if key not in on_disk:
                missing.append(photo["file"])
                continue
            used.add(key)
            images.append({"path": os.path.join(album_dir, on_disk[key]), "photo": photo, "pageGroup": page_index})
    if missing:
        print("LỖI: các ảnh khai báo trong album_meta.json nhưng không có trong private_src/album/:")
        for name in missing:
            print("  -", name)
        sys.exit(1)

    extras = [on_disk[k] for k in on_disk if k not in used]
    if extras:
        print("CẢNH BÁO: có ảnh trong private_src/album/ chưa khai báo trong album_meta.json "
              "-> tự xếp thêm vào các trang cuối (2 ảnh/trang):")
        next_page = len(meta.get("pages", []))
        for i, name in enumerate(extras):
            print("  +", name)
            images.append({
                "path": os.path.join(album_dir, name),
                "photo": {"file": name, "caption": "", "date": "", "rotateDeg": 0, "flipX": False},
                "pageGroup": next_page + i // 2,
            })
    return images


def prepare_out_dir(out_dir, src_dir):
    out_abs, src_abs = os.path.abspath(out_dir), os.path.abspath(src_dir)
    home = os.path.abspath(os.path.expanduser("~"))
    anchor = os.path.abspath(os.sep)
    unsafe = (
        out_abs in (anchor, home)
        or out_abs == src_abs
        or src_abs.startswith(out_abs + os.sep)  # vault không được chứa private_src
        or os.path.basename(out_abs).lower() in ("", "album", "vendor")
    )
    if unsafe:
        sys.exit(f"Từ chối xóa thư mục đầu ra không an toàn: {out_abs}")
    if os.path.isdir(out_abs):
        shutil.rmtree(out_abs)
    os.makedirs(out_abs)
    return out_abs


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    parser = argparse.ArgumentParser(description="Mã hóa album + lá thư vào vault/ (AES-256-GCM + PBKDF2).")
    parser.add_argument("--extra-passphrase", action="store_true", default=False,
                        help="Ghép thêm mật khẩu chữ-số dài vào khóa dẫn xuất (chống dò offline mạnh hơn).")
    parser.add_argument("--password-stdin", action="store_true",
                        help="CHỈ để test tự động: đọc mã (và mật khẩu phụ) từ stdin, mỗi giá trị một dòng.")
    parser.add_argument("--src", default=os.path.join(here, "private_src"), help="Thư mục dữ liệu gốc.")
    parser.add_argument("--out", default=os.path.join(here, "vault"), help="Thư mục đầu ra.")
    args = parser.parse_args()

    letter_path = os.path.join(args.src, "letter.json")
    meta_path = os.path.join(args.src, "album_meta.json")
    for p in (letter_path, meta_path):
        if not os.path.isfile(p):
            sys.exit(f"Không thấy file {p}")
    letter = load_json(letter_path)
    meta = load_json(meta_path)
    images = collect_images(args.src, meta)

    code = ask_code(args.password_stdin)
    extra = ask_extra(args.password_stdin) if args.extra_passphrase else ""
    secret_text = code + "\u0000" + extra if args.extra_passphrase else code

    out_dir = prepare_out_dir(args.out, args.src)
    salt = secrets.token_bytes(SALT_BYTES)
    print(f"Đang dẫn xuất khóa (PBKDF2-SHA256, {ITERATIONS:,} vòng)...")
    aes = AESGCM(derive_key(secret_text, salt))
    del code, extra, secret_text  # không giữ mật khẩu lâu hơn cần thiết

    manifest_images, used_names, total_files = [], set(), 0
    for item in images:
        path = item["path"]
        with open(path, "rb") as fh:
            data = fh.read()
        if len(data) > LARGE_IMAGE_BYTES:
            print(f"  Cảnh báo: '{os.path.basename(path)}' nặng {len(data) / 1024 / 1024:.1f} MB (> 1.5 MB).")
        while True:
            enc_name = secrets.token_hex(8) + ".enc"
            if enc_name not in used_names:
                used_names.add(enc_name)
                break
        with open(os.path.join(out_dir, enc_name), "wb") as fh:
            fh.write(encrypt_blob(aes, data))  # byte gốc (giữ nguyên EXIF)
        total_files += 1
        photo = item["photo"]
        mime = IMAGE_MIME.get(os.path.splitext(path)[1].lower()) or mimetypes.guess_type(path)[0]
        entry = {
            "file": enc_name,
            "mime": mime,
            "caption": photo.get("caption", ""),
            "date": photo.get("date", ""),
            "rotateDeg": photo.get("rotateDeg", 0),
            "flipX": bool(photo.get("flipX", False)),
            "pageGroup": item["pageGroup"],
        }
        if "cropBiasY" in photo:
            entry["cropBiasY"] = photo["cropBiasY"]
        manifest_images.append(entry)

    manifest = {"letter": letter, "images": manifest_images}
    manifest_bytes = json.dumps(manifest, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    with open(os.path.join(out_dir, "manifest.enc"), "wb") as fh:
        fh.write(encrypt_blob(aes, manifest_bytes))  # IV 12 byte riêng
    total_files += 1

    config = {
        "version": 1,
        "kdf": "PBKDF2-SHA256",
        "iterations": ITERATIONS,
        "salt": base64.b64encode(salt).decode("ascii"),
        "extraPassphrase": bool(args.extra_passphrase),
        "manifestFile": "manifest.enc",
    }
    with open(os.path.join(out_dir, "config.json"), "w", encoding="utf-8") as fh:
        json.dump(config, fh, indent=2)
        fh.write("\n")

    size = sum(os.path.getsize(os.path.join(out_dir, n)) for n in os.listdir(out_dir))
    print(f"Hoàn tất: {total_files} file mã hóa (.enc) + config.json, tổng {size / 1024 / 1024:.2f} MB trong '{out_dir}'.")
    print("Bây giờ bạn có thể: git add vault index.html .gitignore && git commit && git push")


if __name__ == "__main__":
    main()