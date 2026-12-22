# Kiến trúc Dự án — 3D Christmas Tree (`Christmas_Tree`)

Tài liệu mô tả kiến trúc hoàn chỉnh sau khi tách `index.html` (~13.303 dòng gốc) thành các **ES Modules thuần** (không cần Vite/bundler, chạy trực tiếp qua `python -m http.server 8000` và GitHub Pages tại subpath `/Christmas_Tree/`).

---

## 1. Nguyên tắc thiết kế & An toàn đường dẫn
- **ES Modules thuần + Import Map:** `index.html` khai báo `<script type="importmap">` trỏ tương đối tới `./vendor/three/build/three.module.js` và `./vendor/three/examples/jsm/`.
- **Đường dẫn tương đối `./` cho GitHub Pages subpath (`/Christmas_Tree/`):**
  - Mọi tài nguyên tĩnh (`./vendor/...`, `./styles/main.css`, `./src/main.js`, `./vault/...`) đều dùng đường dẫn tương đối theo `index.html` / `document.baseURI`.
  - Trong `src/features/vaultCrypto.js`, `VAULT_DIR = './vault/'` và `vaultUrl(name)` luôn dùng `new URL(VAULT_DIR + name, document.baseURI).href`. **Tuyệt đối không** đổi sang `/vault/` (dấu `/` đầu).
- **Bảo mật:** Không đưa mật khẩu, tên ảnh gốc hoặc nội dung lá thư trần từ `private_src/` vào mã nguồn; mọi dữ liệu nhạy cảm được giải mã cục bộ trong RAM bằng Web Crypto API (`PBKDF2-SHA256` + `AES-256-GCM`) từ `./vault/` và xóa sạch khi khóa két hoặc `Replay`.

---

## 2. Cấu trúc thư mục & số dòng thực tế

```text
Christmas_Tree/
├── index.html                        (75 dòng)    # Khung HTML, HUD/popup, SVG favicon, importmap & nạp ./src/main.js
├── ARCHITECTURE.md                                # Tài liệu kiến trúc & hướng dẫn bảo trì
├── styles/
│   └── main.css                      (450 dòng)   # Toàn bộ CSS giao diện, chữ chúc mừng, thư, điều khiển album & nút bấm
├── vendor/                                        # Thư viện Three.js & font cục bộ (offline 100%)
├── vault/                                         # Dữ liệu mã hóa AES-GCM (KHÔNG chỉnh sửa thủ công)
└── src/
    ├── main.js                       (906 dòng)   # Điều phối khởi tạo ctx, ánh sáng, hậu kỳ Bloom, sự kiện chung & vòng lặp frame()
    ├── config.js                     (216 dòng)   # CONFIG tổng (màu sắc, phòng khách, cây thông, nhạc, két sắt) & TWO_PI
    ├── context.js                    (6 dòng)     # Factory createAppContext() khởi tạo object ngữ cảnh dùng chung ctx
    ├── utils/
    │   └── math.js                   (87 dòng)    # Easing, seeded RNG, đường cong xoắn ốc masterSpiralCurve & hàm nội suy
    ├── audio/
    │   └── music.js                  (332 dòng)   # Nhạc nền Jingle Bells (Web Audio API), chuông xe trượt tuyết & nút Music
    ├── scene/
    │   ├── envMap.js                 (53 dòng)    # Procedural PMREM Environment Map cho vật liệu kim loại/thủy tinh
    │   ├── room.js                   (2.089 dòng) # Sàn gỗ, thảm tròn, phòng khách 360°, cửa sổ vòm, cực quang, rèm, vòng hoa
    │   ├── furniture.js              (2.905 dòng) # Lò sưởi & ống khói, kệ sách, góc cửa vòm, đèn chùm, công tắc đôi, két sắt 2 tầng
    │   ├── seatingAndCouple.js       (578 dòng)   # Sofa dài, gối, chăn, ghế đơn, đèn sàn cạnh sofa, bàn trà, cuộn thư
    │   ├── couple.js                 (1.720 dòng) # 2 nhân vật vợ chồng trên sofa (CHỨA chuỗi Base64 mặt nữ FEMALE_FACE_DATA_URL)
    │   ├── poodle.js                 (215 dòng)   # Bé Toy/Teacup Poodle trắng kem xù cuộn ngủ trên đùi cô gái + thở & chữ z Z z
    │   ├── dogBed.js                              # Ổ ngủ Teacup Poodle xanh rêu–trắng kem, chăn đỏ đô, xương bông, bóng len & bát sứ cạnh lò sưởi
    │   ├── cat.js                                 # Bé mèo Tuxedo đen than–trắng kem đeo vòng cổ đỏ đô + chuông vàng, đi dạo 1/3 vòng phía trái-trước cây thông
    │   ├── gifts.js                  (182 dòng)   # 9 hộp quà 3D quanh gốc cây & tính vùng phủ trên thảm tròn
    │   ├── tree.js                   (1.215 dòng) # Thân cây, tán lá InstancedMesh, dây đèn xoắn ốc, vệt sao chổi, quả châu, sao đỉnh
    │   └── atmosphere.js             (391 dòng)   # Tuyết rơi ngoài cửa sổ, bụi sáng trong phòng & hạt bokeh ấm
    └── features/
        ├── vaultCrypto.js            (339 dòng)   # Giải mã AES-256-GCM + PBKDF2 từ ./vault/, giải mã ảnh/thư & dọn RAM
        ├── album.js                  (1.758 dòng) # Sách 3D Album 2026, lật trang 3D, nền tối 3D, gộp Trang 7 · Kết & hiệu ứng 2 nhịp
        ├── safeAndDoor.js            (792 dòng)   # Két sắt 2 tầng, khóa 3 vòng lăn tự do 2 chiều, cửa vòm & sự kiện pointer/wheel/Escape
        └── letter.js                 (119 dòng)   # Popup lá thư & âm thanh giấy mở/đóng thư
```

---

## 3. Cấu trúc `ctx` dùng chung & đồ thị phụ thuộc

### Object ngữ cảnh `ctx`
Khởi tạo bởi `createAppContext(...)` trong `src/main.js` và truyền vào mọi module dựng cảnh/tính năng:
- **Core Three.js:** `CONFIG`, `renderer`, `scene`, `camera`, `controls`, `metallicEnvMap`, `cometLight`, `groundUniforms`.
- **Tham chiếu nội thất & tương tác:** `SAFE_CABINET`, `SAFE_RING_REPEAT`, `SIDE_DOOR`, `safeState`, `vaultState`, `safeRoot`, `safeDoorPivot`, `safeDoorHitbox`, `safeDoorRoot`, `safeLockGroup`, `safeRingHitboxes`, `safeRingTextures`, `safeHandlePivot`, `upperShelfHitbox`, `lowerShelfHitbox`, `safeCompartmentLayout`, `safeHandleGlow`, `safeHandleSparkles`, `doorPivot`, `doorHitbox`, `doorLightDecal`, `scrollGroup`, `scrollRestPos`, `scrollContactShadow`, `scrollGlow`, `scrollSparkles`, `scrollSparkleBase`, `albumChairRefs`, `wallSwitchRefs`, `switchRaycaster`, `createBeveledBox`.
- **Callback & feature API (gắn trước khi tương tác xảy ra để tránh circular import):** `getSafeRingOffset`, `getMusicAudioContext`, `toggleWallSwitch`, `setSwitchRay`, `ctx.letter`, `ctx.vault`, `ctx.album`, `ctx.safe`.

### Đồ thị phụ thuộc (1 chiều, 0 circular import)
```text
index.html
  ├── ./styles/main.css
  └── ./src/main.js
        ├── ./config.js
        ├── ./context.js
        ├── ./utils/math.js               --> ./config.js, three
        ├── ./audio/music.js              --> ./config.js
        ├── ./scene/envMap.js             --> ./config.js, ./utils/math.js, three
        ├── ./scene/room.js               --> ./config.js, ./utils/math.js, three
        ├── ./scene/furniture.js          --> ./config.js, ./utils/math.js, three
        ├── ./scene/seatingAndCouple.js   --> ./scene/couple.js, ./config.js, ./utils/math.js, three
        ├── ./scene/gifts.js              --> ./config.js, ./utils/math.js, three
        ├── ./scene/tree.js               --> ./config.js, ./utils/math.js, three, BufferGeometryUtils
        ├── ./scene/atmosphere.js         --> ./config.js, ./utils/math.js, three
        ├── ./features/letter.js          --> nhận ctx
        ├── ./features/vaultCrypto.js     --> nhận ctx (đọc ./vault/ qua document.baseURI)
        ├── ./features/album.js           --> ./config.js, ./utils/math.js, three, nhận ctx
        └── ./features/safeAndDoor.js     --> ./config.js, ./utils/math.js, three, nhận ctx
```

---

## 4. Quy tắc nhanh cho AI ở các lần chỉnh sửa sau
1. **Chỉnh nhân vật vợ chồng trên sofa (tóc, mặt, da, trang phục, `FEMALE_FACE_DATA_URL`):** chỉ đọc/sửa `src/scene/couple.js` (và `src/scene/seatingAndCouple.js` nếu cần đổi vị trí ngồi trên sofa).
2. **Chỉnh nhạc nền `Jingle Bells` / âm lượng / nút `Music`:** chỉ đọc/sửa `src/audio/music.js` (và `CONFIG.music` trong `src/config.js`).
3. **Chỉnh cây thông, dây đèn, sao chổi, quả châu, ngôi sao đỉnh:** chỉ đọc/sửa `src/scene/tree.js`.
4. **Chỉnh phòng khách, cực quang, cửa sổ vòm, rèm, vòng hoa:** đọc/sửa `src/scene/room.js`.
5. **Chỉnh lò sưởi, kệ sách, cây treo đồ góc cửa, đèn chùm, công tắc đôi, khung két sắt:** đọc/sửa `src/scene/furniture.js`.
6. **Chỉnh sách `Album 2026` / khóa két / cửa vòm / popup thư:** đọc/sửa tương ứng trong `src/features/album.js`, `src/features/safeAndDoor.js`, `src/features/letter.js`, `src/features/vaultCrypto.js`.
7. **Quy tắc bảo mật & chất lượng bắt buộc:**
   - **KHÔNG** đọc, in, trích dẫn hay sửa dữ liệu trong `private_src/` hoặc `vault/`.
   - **KHÔNG** thêm đường dẫn tuyệt đối bắt đầu bằng `/` cho tài nguyên cục bộ; luôn dùng `./`.
   - **KHÔNG** bật `shadowMap` hay thêm `PointLight` động mới nếu không có yêu cầu rõ ràng; giữ vật liệu dưới ngưỡng Bloom `0.88`.
   - Sau mỗi lần sửa JS, luôn chạy `node --check` trên file đã sửa và kiểm tra Console không có lỗi trên `http://localhost:8000`.

---

## 5. Lịch sử hoàn tất 4 đợt refactor (nhánh `refactor/tach-module`)
- **Đợt 0:** Kiểm tra Git sạch, tạo nhánh `refactor/tach-module`, lập sơ đồ ranh giới & viết `ARCHITECTURE.md`.
- **Đợt 1:** Tách `styles/main.css`, `src/config.js`, `src/context.js`, `src/utils/math.js`, `src/scene/envMap.js`.
- **Đợt 2:** Tách `src/scene/room.js`, `furniture.js`, `seatingAndCouple.js`, `couple.js`, `gifts.js` + thêm favicon SVG nội tuyến.
- **Đợt 3:** Tách `src/scene/tree.js`, `atmosphere.js`, `src/features/vaultCrypto.js`, `album.js`, `safeAndDoor.js`, `letter.js`.
- **Đợt 4 (Hoàn tất):** Tách `src/audio/music.js` và `src/main.js`, rút gọn `index.html` xuống **75 dòng** HTML sạch.
