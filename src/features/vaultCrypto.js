// Giải mã két sắt cục bộ bằng Web Crypto API (AES-256-GCM + PBKDF2-SHA256)
// Giữ nguyên đường dẫn tương đối ./vault/ theo document.baseURI để tương thích GitHub Pages subpath.
export function createVaultCrypto(ctx) {
  const { safeState, albumChairRefs, vaultState } = ctx;
  const VAULT_DIR = './vault/';
  const VAULT_DEBOUNCE_MS = 450;
  const VAULT_FETCH_POOL = 3;
  let vaultKey = null;
  let vaultManifest = null;
  let vaultMetaPromise = null;
  let vaultAttemptToken = 0;
  let vaultAttemptTimer = 0;
  let vaultLastFailedCode = '';
  let vaultExtraPassphrase = '';
  let vaultExtraBox = null;
  let vaultWarnedNoCrypto = false;

  // =====================================================================
  // KÉT MÃ HÓA - giải mã cục bộ bằng Web Crypto API (AES-256-GCM + PBKDF2-SHA256)
  // Không có mật khẩu, nội dung thư hay tên ảnh gốc nào trong mã nguồn này.
  // =====================================================================
  function vaultUrl(name) {
    return new URL(VAULT_DIR + name, document.baseURI).href;
  }

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // Chỉ tải 2 file rất nhỏ (config.json + manifest.enc) khi người xem zoom vào khóa số.
  function loadVaultMeta() {
    if (!vaultMetaPromise) {
      const promise = (async () => {
        const configResponse = await fetch(vaultUrl('config.json'), { cache: 'no-cache' });
        if (!configResponse.ok) throw new Error('vault/config.json');
        const config = await configResponse.json();
        const manifestName = /^[\w.-]+$/.test(config.manifestFile || '') ? config.manifestFile : 'manifest.enc';
        const manifestResponse = await fetch(vaultUrl(manifestName), { cache: 'no-cache' });
        if (!manifestResponse.ok) throw new Error('vault/manifest');
        return { config, manifestBytes: new Uint8Array(await manifestResponse.arrayBuffer()) };
      })();
      promise.catch(() => {
        vaultMetaPromise = null;
        console.warn('Không tải được dữ liệu két sắt.');
      });
      vaultMetaPromise = promise;
    }
    return vaultMetaPromise;
  }

  async function deriveVaultKey(code, extra, config) {
    const secret = new TextEncoder().encode(config.extraPassphrase ? `${code}\u0000${extra}` : code);
    const baseKey = await crypto.subtle.importKey('raw', secret, 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt: b64ToBytes(config.salt), iterations: config.iterations },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
  }

  // Định dạng file: 12 byte IV || ciphertext || 16 byte GCM tag
  function vaultDecrypt(key, bytes) {
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
  }

  function currentRingCode() {
    return safeState.ringValues.map((value) => String(value).padStart(2, '0')).join('');
  }

  function cancelVaultAttempt() {
    vaultAttemptToken += 1;
    if (vaultAttemptTimer) clearTimeout(vaultAttemptTimer);
    vaultAttemptTimer = 0;
  }

  // Debounce sau lần nhả tay gần nhất; attemptToken hủy lượt kiểm tra cũ nếu người dùng kéo tiếp.
  function scheduleVaultAttempt() {
    if (vaultAttemptTimer) clearTimeout(vaultAttemptTimer);
    const token = ++vaultAttemptToken;
    vaultAttemptTimer = setTimeout(() => {
      vaultAttemptTimer = 0;
      void runVaultAttempt(token);
    }, VAULT_DEBOUNCE_MS);
  }

  async function runVaultAttempt(token) {
    if (token !== vaultAttemptToken || !ctx.safe.isSafeLockFocused() || safeState.unlocked || safeState.unlockTransition) return;
    if (!window.crypto || !window.crypto.subtle) {
      if (!vaultWarnedNoCrypto) {
        vaultWarnedNoCrypto = true;
        console.warn('Web Crypto cần http://localhost hoặc HTTPS (không chạy được với file://).');
      }
      return;
    }
    const code = currentRingCode();
    if (code === vaultLastFailedCode) return;
    let meta;
    try {
      meta = await loadVaultMeta();
    } catch {
      return;
    }
    if (token !== vaultAttemptToken) return;
    if (meta.config.extraPassphrase && !vaultExtraPassphrase) return;
    let key;
    let manifest;
    try {
      key = await deriveVaultKey(code, vaultExtraPassphrase, meta.config);
      if (token !== vaultAttemptToken) return;
      const plain = await vaultDecrypt(key, meta.manifestBytes);
      manifest = JSON.parse(new TextDecoder().decode(plain));
    } catch {
      // Sai mã: AES-GCM ném OperationError -> bắt im lặng, vòng lăn vẫn xoay tiếp.
      if (token === vaultAttemptToken) vaultLastFailedCode = code;
      return;
    }
    if (token !== vaultAttemptToken) return;
    onVaultUnlocked(key, manifest);
  }

  function onVaultUnlocked(key, manifest) {
    if (safeState.unlocked || safeState.unlockTransition) return;
    vaultKey = key;
    vaultManifest = manifest;
    hideVaultExtraBox();
    const groups = groupVaultImages(Array.isArray(manifest.images) ? manifest.images : []);
    vaultState.albumPageCount = groups.length;
    if (albumChairRefs) {
      ctx.album.createAlbumInChair(albumChairRefs.chair, albumChairRefs.seatCushion, albumChairRefs.pillow);
      ctx.album.positionAlbumInSafe();
    }
    void startVaultAlbumLoad(groups);
    safeState.unlockTransition = { start: performance.now(), duration: 280 };
    void ctx.safe.playSafeLatchSound();
  }

  function groupVaultImages(images) {
    const pages = [];
    const byKey = new Map();
    images.forEach((image, index) => {
      const groupKey = Number.isInteger(image.pageGroup) ? `g${image.pageGroup}` : `a${Math.floor(index / 2)}`;
      let group = byKey.get(groupKey);
      if (!group) {
        group = { photos: [], indices: [] };
        byKey.set(groupKey, group);
        pages.push(group);
      }
      group.photos.push({
        caption: image.caption || '',
        date: image.date || '',
        rotateDeg: image.rotateDeg || 0,
        flipX: Boolean(image.flipX),
        cropBiasY: image.cropBiasY
      });
      group.indices.push(index);
    });
    return pages;
  }

  function closeBitmap(bitmap) {
    if (bitmap && typeof bitmap.close === 'function') bitmap.close();
  }

  async function decodeVaultImage(blob) {
    if (typeof createImageBitmap === 'function') {
      try {
        return await createImageBitmap(blob, { imageOrientation: 'from-image' });
      } catch {
        try {
          return await createImageBitmap(blob);
        } catch {
          // Rơi xuống bộ giải mã ảnh của trình duyệt.
        }
      }
    }
    let imageUrl = null;
    try {
      imageUrl = URL.createObjectURL(blob);
      return await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = imageUrl;
      });
    } catch {
      return null;
    } finally {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    }
  }

  async function loadVaultAlbumBitmaps(session, key, images) {
    const results = new Array(images.length).fill(null);
    let cursor = 0;
    const worker = async () => {
      while (cursor < images.length) {
        const index = cursor++;
        if (session !== vaultState.vaultSession) return;
        const entry = images[index];
        if (!entry || !/^[\w.-]+$/.test(entry.file || '')) continue;
        try {
          const response = await fetch(vaultUrl(entry.file));
          if (!response.ok) continue;
          const plain = await vaultDecrypt(key, new Uint8Array(await response.arrayBuffer()));
          if (session !== vaultState.vaultSession) return;
          results[index] = await decodeVaultImage(new Blob([plain], { type: entry.mime || 'image/jpeg' }));
        } catch {
          results[index] = null;
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(VAULT_FETCH_POOL, images.length) }, worker));
    return results;
  }

  // Ngay khi két mở khóa: âm thầm giải mã toàn bộ ảnh rồi vẽ lên texture các trang album.
  function startVaultAlbumLoad(groups) {
    const session = vaultState.vaultSession;
    const key = vaultKey;
    const images = vaultManifest.images || [];
    vaultState.albumPagesReady = false;
    vaultState.albumReadyPromise = (async () => {
      const bitmaps = await loadVaultAlbumBitmaps(session, key, images);
      if (session !== vaultState.vaultSession) {
        bitmaps.forEach(closeBitmap);
        return false;
      }
      groups.forEach((group, pageIndex) => {
        const material = ctx.album.getAlbumFaceMaterials()[pageIndex + 1];
        if (!material) return;
        const canvas = ctx.album.createAlbumPhotoPageCanvas(
          { photos: group.photos },
          pageIndex,
          group.indices.map((i) => bitmaps[i])
        );
        const texture = ctx.album.createAlbumTexture(canvas);
        material.map = ctx.album.configureAlbumPageTexture(
          (pageIndex + 1) % 2 === 1 ? ctx.album.orientAlbumBackTexture(texture) : texture
        );
        material.needsUpdate = true;
      });
      bitmaps.forEach(closeBitmap);
      vaultState.albumPagesReady = true;
      return true;
    })();
    return vaultState.albumReadyPromise;
  }

  function renderVaultLetter() {
    const letter = vaultManifest && vaultManifest.letter;
    if (!letter) return false;
    document.getElementById('letter-salutation').textContent = letter.salutation || '';
    document.getElementById('letter-body').textContent = letter.body || '';
    document.getElementById('letter-closing').textContent = letter.closing || '';
    document.getElementById('letter-signature').textContent = letter.signature || '';
    return true;
  }

  function clearVaultLetter() {
    ['letter-salutation', 'letter-body', 'letter-closing', 'letter-signature'].forEach((id) => {
      const element = document.getElementById(id);
      if (element) element.textContent = '';
    });
  }

  // Ô nhập mật khẩu phụ (chỉ xuất hiện khi vault/config.json có extraPassphrase: true)
  function showVaultExtraBox() {
    if (!vaultExtraBox) {
      const box = document.createElement('div');
      box.id = 'vault-extra';
      box.style.cssText = 'position:fixed;left:50%;bottom:max(24px,env(safe-area-inset-bottom,0px));' +
        'transform:translateX(-50%);z-index:30;display:flex;gap:10px;align-items:center;padding:10px 14px;' +
        'border-radius:10px;background:rgba(18,12,8,.84);border:1px solid rgba(202,158,91,.5);' +
        'color:#f1e3c6;font:14px/1.2 Georgia,serif;';
      const label = document.createElement('label');
      label.textContent = 'Mật khẩu phụ';
      label.htmlFor = 'vault-extra-input';
      const input = document.createElement('input');
      input.id = 'vault-extra-input';
      input.type = 'password';
      input.autocomplete = 'new-password';
      input.spellcheck = false;
      input.style.cssText = 'width:min(52vw,260px);padding:6px 8px;border-radius:6px;' +
        'border:1px solid rgba(202,158,91,.5);background:#120c08;color:#f1e3c6;font:inherit;';
      input.addEventListener('input', () => {
        vaultExtraPassphrase = input.value;
        vaultLastFailedCode = '';
        if (ctx.safe.isSafeLockFocused() && !safeState.unlocked) scheduleVaultAttempt();
      });
      ['pointerdown', 'pointerup', 'click'].forEach((type) => {
        box.addEventListener(type, (event) => {
          event.stopPropagation();
        });
      });
      box.append(label, input);
      document.body.appendChild(box);
      vaultExtraBox = box;
    }
    vaultExtraBox.style.display = 'flex';
  }

  function hideVaultExtraBox() {
    if (vaultExtraBox) vaultExtraBox.style.display = 'none';
  }


  function lockVaultMemory() {
    cancelVaultAttempt();
    vaultState.vaultSession += 1;
    vaultKey = null;
    vaultManifest = null;
    vaultExtraPassphrase = '';
    vaultLastFailedCode = '';
    vaultState.albumReadyPromise = null;
    vaultState.albumPagesReady = false;
    vaultState.albumOpenWaiting = false;
    clearVaultLetter();
    if (vaultExtraBox) {
      const input = vaultExtraBox.querySelector('input');
      if (input) input.value = '';
      hideVaultExtraBox();
    }
    ctx.album.disposeAlbum();
  }


  return {
    vaultUrl,
    loadVaultMeta,
    cancelVaultAttempt,
    scheduleVaultAttempt,
    runVaultAttempt,
    renderVaultLetter,
    clearVaultLetter,
    showVaultExtraBox,
    hideVaultExtraBox,
    lockVaultMemory
  };
}
