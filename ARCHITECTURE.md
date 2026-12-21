# Kiến trúc Dự án — 3D Christmas Tree (`Christmas_Tree`)

Tài liệu mô tả cấu trúc tách module **ES Modules thuần** (không cần Vite/bundler, chạy trực tiếp qua `python -m http.server 8000` và GitHub Pages tại subpath `/Christmas_Tree/`).

## 1. Nguyên tắc thiết kế
- **ES Modules thuần + Import Map:** `index.html` khai báo `<script type="importmap">` trỏ tương đối tới `./vendor/three/build/three.module.js` và `./vendor/three/examples/jsm/`. Mọi đường dẫn tài nguyên (`./styles/...`, `./src/...`, `./vault/...`) luôn dùng tiền tố `./` để tương thích tuyệt đối với GitHub Pages subpath.
- **Đối tượng ngữ cảnh dùng chung (`ctx`):** Khởi tạo từ `src/context.js` và truyền vào các hàm builder `buildXxx(ctx)` / `createXxx(ctx)`. Mỗi module chỉ destructure các trường cần thiết từ `ctx`, tránh vòng lặp import (*circular imports*) và giữ nguyên 100% thứ tự khởi tạo / seeded RNG.
- **Bảo mật:** Tuyệt đối không đưa dữ liệu từ `private_src/` vào mã nguồn; mọi nội dung thư & ảnh album tiếp tục giải mã cục bộ qua Web Crypto (`AES-GCM + PBKDF2`) từ `./vault/`.

## 2. Cấu trúc thư mục mục tiêu

```text
Christmas_Tree/
├── index.html                  # HTML khung trang, importmap & điểm khởi chạy
├── ARCHITECTURE.md             # Tài liệu kiến trúc & lộ trình tách module
├── styles/
│   └── main.css                # Toàn bộ CSS giao diện, thư, album, nút điều khiển
├── vendor/                     # Thư viện Three.js & font cục bộ (offline 100%)
├── vault/                      # Dữ liệu mã hóa AES-GCM (không đụng tới)
└── src/
    ├── config.js               # CONFIG tổng & hằng số toán học (TWO_PI)
    ├── context.js              # Factory tạo object ngữ cảnh dùng chung ctx
    ├── utils/
    │   └── math.js             # Easing, seeded RNG, đường cong xoắn ốc cây thông
    ├── scene/
    │   ├── envMap.js           # Procedural PMREM Environment Map
    │   ├── room.js             # Sàn gỗ, thảm tròn, phòng khách 360°, cửa sổ vòm, cực quang, rèm, vòng hoa
    │   ├── furniture.js        # Lò sưởi, kệ sách, góc cửa vòm, đèn chùm, công tắc đôi, két sắt 2 tầng
    │   ├── seatingAndCouple.js # Sofa, gối, chăn, ghế đơn, đèn sàn, bàn trà, cuộn thư
    │   ├── couple.js           # 2 nhân vật vợ chồng trên sofa (tách riêng để dễ chỉnh tóc/mặt/da)
    │   ├── gifts.js            # 9 hộp quà 3D quanh gốc cây & trải thảm tròn
    │   ├── tree.js             # [Đợt 3] Thân cây, tán lá InstancedMesh, dây đèn, quả châu, sao đỉnh
    │   └── atmosphere.js       # [Đợt 3] Tuyết ngoài trời, bụi sáng trong phòng, bokeh
    ├── features/
    │   ├── vaultCrypto.js      # [Đợt 3] Giải mã AES-GCM + PBKDF2, quản lý phiên bộ nhớ
    │   ├── album.js            # [Đợt 3] Sách 3D Album 2026, lật trang & hiệu ứng 2 nhịp
    │   ├── safeAndDoor.js      # [Đợt 3] Két sắt 2 tầng, khóa 3 vòng lăn, cửa vòm
    │   └── letter.js           # [Đợt 3] Popup lá thư & âm thanh giấy
    ├── audio/
    │   └── music.js            # [Đợt 4] Nhạc nền Jingle Bells & hiệu ứng chuông Web Audio
    └── main.js                 # [Đợt 4] Điều phối khởi tạo, post-processing Bloom & vòng lặp frame()
```

## 3. Đồ thị phụ thuộc (1 chiều, không circular import)
```text
index.html
  ├── ./styles/main.css
  └── main / inline module
        ├── ./src/config.js
        ├── ./src/context.js
        ├── ./src/utils/math.js      --> ./src/config.js, three
        ├── ./src/scene/envMap.js          --> ./src/config.js, ./src/utils/math.js, three
        ├── ./src/scene/room.js            --> ./src/config.js, ./src/utils/math.js, three
        ├── ./src/scene/furniture.js       --> ./src/config.js, ./src/utils/math.js, three
        ├── ./src/scene/seatingAndCouple.js--> ./src/scene/couple.js, ./src/config.js, ./src/utils/math.js, three
        ├── ./src/scene/gifts.js           --> ./src/config.js, ./src/utils/math.js, three
        └── (các module Đợt 3–4 nhận ctx từ main)
```

## 4. Lộ trình thực hiện theo đợt (An toàn — kiểm chứng từng đợt)
- **Đợt 0 (Hoàn tất):** Kiểm tra Git sạch, tạo nhánh `refactor/tach-module`, khảo sát ranh giới code và viết `ARCHITECTURE.md`.
- **Đợt 1 (Hoàn tất):** Tách 4 phần rủi ro thấp nhất + tạo `ctx`:
  1. `styles/main.css`
  2. `src/config.js`
  3. `src/utils/math.js`
  4. `src/scene/envMap.js` + `src/context.js`
- **Đợt 2 (Hoàn tất):** Tách bối cảnh phòng khách (`room.js`, `furniture.js`, `seatingAndCouple.js`, `couple.js`, `gifts.js`) + thêm favicon SVG nội tuyến hết lỗi 404 `/favicon.ico`.
- **Đợt 3 (Chờ duyệt):** Tách cây thông & bầu khí quyển (`tree.js`, `atmosphere.js`) và nhóm tương tác (`vaultCrypto.js`, `album.js`, `safeAndDoor.js`, `letter.js`).
- **Đợt 4 (Chờ duyệt):** Tách `audio/music.js` và đưa phần điều phối chính ra `src/main.js` (thu gọn `index.html` còn ~100 dòng HTML sạch).
