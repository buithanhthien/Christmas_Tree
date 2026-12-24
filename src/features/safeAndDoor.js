import * as THREE from 'three';
import { CONFIG } from '../config.js?v=fire-only-1';
import { clamp, easeOutCubic, easeInOutCubic } from '../utils/math.js';

export const SAFE_RING_REPEAT = 0.05;

export function getSafeRingOffset(value) {
  const centeredOffset = (value + 0.5) / 100 - SAFE_RING_REPEAT / 2;
  return (centeredOffset % 1 + 1) % 1;
}

export function createSafeAndDoorFeature(ctx) {
  const {
    renderer,
    camera,
    controls,
    safeState,
    safeRoot,
    safeDoorPivot,
    safeDoorHitbox,
    safeDoorRoot,
    safeLockGroup,
    safeRingHitboxes,
    safeRingTextures,
    safeHandlePivot,
    upperShelfHitbox,
    lowerShelfHitbox,
    safeCompartmentLayout,
    safeHandleGlow,
    safeHandleSparkles,
    doorPivot,
    doorHitbox,
    doorLightDecal,
    scrollGroup,
    scrollRestPos,
    scrollContactShadow,
    scrollGlow,
    scrollSparkles,
    scrollSparkleBase,
    wallSwitchRefs,
    switchRaycaster
  } = ctx;

  let activeDragRing = -1;
  let safePointerDown = null;
  let safeRingDrag = null;
  let safeLockFocused = false;
  let safeOpenFocused = false;
  let safeOpenOutsidePointerDown = null;
  let safeCameraTransition = null;
  let safeSavedCamera = null;
  let doorOpen = false;
  let doorAngle = 0;
  let doorTargetAngle = 0;
  let doorTransition = null;
  let doorPointerDown = null;
  let albumPointerDown = null;
  let switchPointerDown = null;

  function positionSafeContents() {
    if (!safeRoot || !scrollGroup || !safeCompartmentLayout) {
      throw new Error('Không thể đặt thư vào két: thiếu đối tượng nội thất.');
    }

    if (scrollGroup.parent) scrollGroup.parent.remove(scrollGroup);
    safeRoot.add(scrollGroup);
    scrollGroup.position.set(safeCompartmentLayout.centerX, 0, 0);
    scrollGroup.rotation.set(0, Math.PI / 2, 0);
    safeRoot.updateMatrixWorld(true);
    scrollGroup.updateMatrixWorld(true);
    const scrollBounds = new THREE.Box3().setFromObject(scrollGroup);
    scrollGroup.position.y += safeCompartmentLayout.upperShelfTopY - scrollBounds.min.y + 0.004;
    scrollRestPos.copy(scrollGroup.position);

    if (scrollContactShadow && scrollContactShadow.parent) {
      scrollContactShadow.parent.remove(scrollContactShadow);
      safeRoot.add(scrollContactShadow);
      scrollContactShadow.position.set(
        safeCompartmentLayout.centerX,
        safeCompartmentLayout.upperShelfTopY + 0.002,
        0
      );
    }
    if (scrollGlow && scrollGlow.parent) {
      scrollGlow.parent.remove(scrollGlow);
      safeRoot.add(scrollGlow);
      scrollGlow.position.set(
        safeCompartmentLayout.centerX,
        safeCompartmentLayout.upperShelfTopY + 0.006,
        0
      );
    }
    if (scrollSparkles && scrollSparkles.parent) {
      scrollSparkles.parent.remove(scrollSparkles);
      safeRoot.add(scrollSparkles);
      scrollSparkleBase.length = 0;
      const sparkPositions = scrollSparkles.geometry.attributes.position;
      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2;
        const radius = 0.18 + (i % 2) * 0.035;
        const base = {
          x: scrollRestPos.x + Math.cos(angle) * radius,
          y: scrollRestPos.y + 0.09 + (i % 2) * 0.025,
          z: Math.sin(angle) * radius,
          phase: i * 1.71
        };
        scrollSparkleBase.push(base);
        sparkPositions.setXYZ(i, base.x, base.y, base.z);
      }
      sparkPositions.needsUpdate = true;
    }

    safeRoot.updateMatrixWorld(true);
  }

  // Đặt album (dựng sau khi giải mã) vào ngăn dưới của két

  function setSafeRingValue(index, value) {
    safeState.ringValues[index] = (value + 100) % 100;
    safeRingTextures[index].offset.x = getSafeRingOffset(safeState.ringValues[index]);
    ctx.vault.cancelVaultAttempt();
    updateSafeRingProgress();
  }

  function updateSafeRingProgress() {
    // Không còn so khớp từng vòng với một dãy số trong mã nguồn: mã đúng chỉ được xác nhận bằng giải mã AES-GCM.
    safeState.ringProgress = 0;
  }

  function resetSafeCombination() {
    safeState.ringProgress = 0;
    CONFIG.livingRoom.safe.initialValues.forEach((value, index) => setSafeRingValue(index, value));
  }

  function startSafeCameraTransition(position, target, duration, onComplete) {
    safeCameraTransition = {
      start: performance.now(),
      duration,
      fromPosition: camera.position.clone(),
      fromTarget: controls.target.clone(),
      toPosition: position.clone(),
      toTarget: target.clone(),
      onComplete
    };
  }

  function focusSafeLock() {
    if (safeLockFocused || safeState.doorOpen || ctx.letter.isLetterOpen() || ctx.album.isAlbumOpen() ||
        safeState.doorTransition || !safeLockGroup || safeCameraTransition) return;
    safeDoorPivot.updateMatrixWorld(true);
    safeLockGroup.updateMatrixWorld(true);
    const target = safeLockGroup.getWorldPosition(new THREE.Vector3());
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(safeDoorRoot.matrixWorld).normalize();
    const position = target.clone().addScaledVector(normal, 1.42);
    position.y += 0.025;
    safeSavedCamera = {
      position: camera.position.clone(),
      target: controls.target.clone(),
      minDistance: controls.minDistance
    };
    controls.minDistance = 0.65;
    safeLockFocused = true;
    ctx.vault.loadVaultMeta().then((meta) => {
      if (meta.config.extraPassphrase && safeLockFocused && !safeState.unlocked) ctx.vault.showVaultExtraBox();
    }).catch(() => {});
    safeRingDrag = null;
    controls.enabled = false;
    startSafeCameraTransition(position, target, 720);
  }

  function leaveSafeLock() {
    if (!safeLockFocused || !safeSavedCamera) return;
    safeRingDrag = null;
    activeDragRing = -1;
    safeLockFocused = false;
    safeState.unlockTransition = null;
    safeState.unlocked = false;
    safeState.handleTransition = null;
    ctx.vault.cancelVaultAttempt();
    ctx.vault.hideVaultExtraBox();
    resetSafeCombination();
    controls.enabled = false;
    const saved = safeSavedCamera;
    startSafeCameraTransition(saved.position, saved.target, 680, () => {
      controls.minDistance = saved.minDistance;
      controls.enabled = !ctx.letter.isLetterOpen() && !ctx.album.isAlbumOpen();
      safeSavedCamera = null;
      renderer.domElement.focus({ preventScroll: true });
    });
  }

  function leaveSafeOpenView() {
    if (!safeOpenFocused || !safeSavedCamera || safeCameraTransition || safeState.doorTransition ||
        ctx.letter.isLetterOpen() || ctx.album.isAlbumOpen()) {
      return false;
    }
    safeOpenFocused = false;
    safeOpenOutsidePointerDown = null;
    controls.enabled = false;
    const saved = safeSavedCamera;
    startSafeCameraTransition(saved.position, saved.target, 680, () => {
      controls.minDistance = saved.minDistance;
      controls.enabled = !ctx.letter.isLetterOpen() && !ctx.album.isAlbumOpen();
      safeSavedCamera = null;
      renderer.domElement.focus({ preventScroll: true });
    });
    return true;
  }

  function clearSafeOpenFocus() {
    if (!safeOpenFocused) return;
    safeOpenFocused = false;
    safeOpenOutsidePointerDown = null;
    if (safeSavedCamera) {
      controls.minDistance = safeSavedCamera.minDistance;
      safeSavedCamera = null;
    }
  }

  async function playSafeRollerSound() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    try {
      const context = ctx.getMusicAudioContext() || ctx.letter.getAudioContext() || new AudioContextClass();
      if (!ctx.getMusicAudioContext() && !ctx.letter.getAudioContext()) ctx.letter.setAudioContext(context);
      if (context.state !== 'running') await context.resume();
      if (context.state !== 'running') return;
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(740, now);
      oscillator.frequency.exponentialRampToValueAtTime(520, now + 0.055);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.018, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.08);
    } catch (error) {
      console.warn('Không thể phát âm thanh khóa cơ:', error);
    }
  }

  async function playSafeLatchSound() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    try {
      const context = ctx.getMusicAudioContext() || ctx.letter.getAudioContext() || new AudioContextClass();
      if (!ctx.getMusicAudioContext() && !ctx.letter.getAudioContext()) ctx.letter.setAudioContext(context);
      if (context.state !== 'running') await context.resume();
      if (context.state !== 'running') return;
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const toneGain = context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(190, now);
      oscillator.frequency.exponentialRampToValueAtTime(112, now + 0.18);
      toneGain.gain.setValueAtTime(0.0001, now);
      toneGain.gain.linearRampToValueAtTime(0.042, now + 0.012);
      toneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      oscillator.connect(toneGain);
      toneGain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.25);
    } catch (error) {
      console.warn('Không thể phát âm thanh chốt két:', error);
    }
  }

  function applySafeRingDrag(event) {
    if (!safeRingDrag || safeRingDrag.index !== activeDragRing ||
        safeCameraTransition || safeState.unlockTransition) return;
    const drag = safeRingDrag;
    const deltaX = event.clientX - drag.lastX;
    drag.lastX = event.clientX;
    drag.totalPixels -= deltaX;
    const desiredSteps = Math.sign(drag.totalPixels) *
      Math.floor(Math.abs(drag.totalPixels) / 9 + 0.5);
    let pendingSteps = desiredSteps - drag.appliedSteps;
    const dragDirection = Math.sign(deltaX);
    if (!pendingSteps || !dragDirection) return;
    const config = CONFIG.livingRoom.safe;
    if (config.sequentialStages && drag.index !== safeState.ringProgress) return;
    if (config.strictDirection && dragDirection !== config.directions[drag.index]) {
      resetSafeCombination();
      drag.cancelled = true;
      void playSafeRollerSound();
      return;
    }
    while (pendingSteps !== 0) {
      const step = Math.sign(pendingSteps);
      setSafeRingValue(drag.index, safeState.ringValues[drag.index] + step);
      drag.appliedSteps += step;
      pendingSteps -= step;
      void playSafeRollerSound();
    }
  }

  function moveSafeRingBy(index, step, pointerDirection) {
    const config = CONFIG.livingRoom.safe;
    if (config.sequentialStages && index !== safeState.ringProgress) return false;
    if (config.strictDirection && pointerDirection !== config.directions[index]) {
      resetSafeCombination();
      void playSafeRollerSound();
      return false;
    }
    setSafeRingValue(index, safeState.ringValues[index] + step);
    void playSafeRollerSound();
    return true;
  }

  function finishSafeDialing() {
    if (!safeLockFocused || safeState.unlocked || safeState.unlockTransition) return;
    ctx.vault.scheduleVaultAttempt();
  }

  const albumRaycaster = new THREE.Raycaster();
  const albumPointer = new THREE.Vector2();
  const doorRaycaster = new THREE.Raycaster();
  const doorPointer = new THREE.Vector2();
  const safeRaycaster = new THREE.Raycaster();
  const safePointer = new THREE.Vector2();

  function setAlbumRay(pointerEvent) {
    const rect = renderer.domElement.getBoundingClientRect();
    albumPointer.x = ((pointerEvent.clientX - rect.left) / rect.width) * 2 - 1;
    albumPointer.y = -((pointerEvent.clientY - rect.top) / rect.height) * 2 + 1;
    albumRaycaster.setFromCamera(albumPointer, camera);
  }

  function setDoorRay(pointerEvent) {
    const rect = renderer.domElement.getBoundingClientRect();
    doorPointer.x = ((pointerEvent.clientX - rect.left) / rect.width) * 2 - 1;
    doorPointer.y = -((pointerEvent.clientY - rect.top) / rect.height) * 2 + 1;
    doorRaycaster.setFromCamera(doorPointer, camera);
  }

  function setSafeRay(pointerEvent) {
    const rect = renderer.domElement.getBoundingClientRect();
    safePointer.x = ((pointerEvent.clientX - rect.left) / rect.width) * 2 - 1;
    safePointer.y = -((pointerEvent.clientY - rect.top) / rect.height) * 2 + 1;
    safeRaycaster.setFromCamera(safePointer, camera);
  }

  renderer.domElement.addEventListener('wheel', (event) => {
    if (!safeLockFocused || safeCameraTransition || safeState.unlockTransition || safeRingDrag) return;
    setSafeRay(event);
    const ringHit = safeRaycaster.intersectObjects(safeRingHitboxes, false)[0];
    if (!ringHit) return;
    const delta = event.deltaX || event.deltaY;
    if (!delta) return;
    event.preventDefault();
    const index = safeRingHitboxes.indexOf(ringHit.object);
    const pointerDirection = Math.sign(delta);
    if (moveSafeRingBy(index, -pointerDirection, pointerDirection)) finishSafeDialing();
  }, { passive: false });

  function getSafeClickableObjects() {
    const hitboxes = [safeDoorHitbox];
    if (safeState.doorOpen && !safeState.doorTransition) {
      hitboxes.push(upperShelfHitbox, lowerShelfHitbox);
    }
    return hitboxes.filter(Boolean);
  }

  async function playDoorSound(opening) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    try {
      const context = ctx.getMusicAudioContext() || ctx.letter.getAudioContext() || new AudioContextClass();
      if (!ctx.getMusicAudioContext() && !ctx.letter.getAudioContext()) ctx.letter.setAudioContext(context);
      if (context.state !== 'running') await context.resume();
      if (context.state !== 'running') return;
      const now = context.currentTime;
      const duration = opening ? 0.22 : 0.18;
      const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length);
      }
      const noise = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const noiseGain = context.createGain();
      noise.buffer = buffer;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(opening ? 920 : 410, now);
      filter.frequency.exponentialRampToValueAtTime(opening ? 560 : 230, now + duration);
      filter.Q.setValueAtTime(opening ? 0.85 : 0.65, now);
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.linearRampToValueAtTime(opening ? 0.028 : 0.035, now + 0.025);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(context.destination);
      noise.start(now);
      noise.stop(now + duration + 0.01);

      const notes = opening ? [783.99, 987.77, 1174.66] : [196, 146.83];
      notes.forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = now + (opening ? index * 0.055 : index * 0.025);
        const noteDuration = opening ? 0.30 : 0.16;
        oscillator.type = opening ? 'sine' : 'triangle';
        oscillator.frequency.setValueAtTime(frequency, start);
        if (!opening) oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.72, start + noteDuration);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(opening ? 0.018 : 0.022, start + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + noteDuration);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + noteDuration + 0.01);
      });
    } catch (error) {
      console.warn('Không thể phát âm thanh cửa gỗ:', error);
    }
  }

  function toggleDoor() {
    if (!doorPivot || ctx.letter.isLetterOpen() || ctx.album.isAlbumOpen()) return;
    doorOpen = !doorOpen;
    doorTargetAngle = doorOpen ? -1.30 : 0;
    doorTransition = {
      start: performance.now(),
      duration: 820,
      fromAngle: doorAngle,
      toAngle: doorTargetAngle,
      opening: doorOpen
    };
    void playDoorSound(doorOpen);
  }

  function updateDoorMotion(now) {
    if (!doorTransition) return;
    const transition = doorTransition;
    const raw = clamp((now - transition.start) / transition.duration, 0, 1);
    const eased = transition.opening ? easeOutCubic(raw) : easeInOutCubic(raw);
    doorAngle = THREE.MathUtils.lerp(transition.fromAngle, transition.toAngle, eased);
    doorPivot.rotation.y = doorAngle;
    if (doorLightDecal) {
      doorLightDecal.material.opacity = 0.16 * clamp(Math.abs(doorAngle) / 1.30, 0, 1);
    }
    if (raw >= 1) {
      doorAngle = transition.toAngle;
      doorPivot.rotation.y = doorAngle;
      doorTransition = null;
    }
  }

  function toggleSafeDoor() {
    if (!safeDoorPivot || ctx.letter.isLetterOpen() || ctx.album.isAlbumOpen() || safeState.doorTransition) return;
    if (!safeState.unlocked) {
      focusSafeLock();
      return;
    }

    safeState.doorOpen = !safeState.doorOpen;
    safeState.doorTransition = {
      start: performance.now(),
      duration: 760,
      fromAngle: safeState.doorAngle,
      toAngle: safeState.doorOpen ? THREE.MathUtils.degToRad(109) : 0,
      opening: safeState.doorOpen
    };
    if (!safeState.doorOpen) {
      if (upperShelfHitbox) upperShelfHitbox.visible = false;
      if (lowerShelfHitbox) lowerShelfHitbox.visible = false;
      ctx.album.setAlbumClosedHitboxVisible(false);
      if (safeOpenFocused && safeSavedCamera && !safeCameraTransition) {
        safeOpenFocused = false;
        safeOpenOutsidePointerDown = null;
        const saved = safeSavedCamera;
        controls.enabled = false;
        startSafeCameraTransition(saved.position, saved.target, 680, () => {
          controls.minDistance = saved.minDistance;
          controls.enabled = !safeState.doorTransition && !ctx.letter.isLetterOpen() && !ctx.album.isAlbumOpen();
          safeSavedCamera = null;
          renderer.domElement.focus({ preventScroll: true });
        });
      }
    }
    if (safeHandleGlow) safeHandleGlow.visible = !safeState.doorOpen;
    if (safeHandleSparkles) safeHandleSparkles.visible = !safeState.doorOpen;
  }

  function updateSafeMotion(now) {
    if (safeState.unlockTransition &&
        now - safeState.unlockTransition.start >= safeState.unlockTransition.duration) {
      safeState.unlockTransition = null;
      safeState.unlocked = true;
      safeState.handleTransition = {
        start: now,
        duration: 420,
        fromAngle: safeHandlePivot.rotation.z,
        toAngle: safeHandlePivot.rotation.z + Math.PI * 0.5
      };
      safeLockFocused = false;
      safeOpenFocused = Boolean(safeSavedCamera);
      safeOpenOutsidePointerDown = null;
      safeRingDrag = null;
      activeDragRing = -1;
      controls.enabled = false;
      toggleSafeDoor();
    }

    if (safeCameraTransition) {
      const transition = safeCameraTransition;
      const raw = clamp((now - transition.start) / transition.duration, 0, 1);
      const eased = easeInOutCubic(raw);
      camera.position.lerpVectors(transition.fromPosition, transition.toPosition, eased);
      controls.target.lerpVectors(transition.fromTarget, transition.toTarget, eased);
      camera.lookAt(controls.target);
      if (raw >= 1) {
        camera.position.copy(transition.toPosition);
        controls.target.copy(transition.toTarget);
        camera.lookAt(controls.target);
        controls.update();
        safeCameraTransition = null;
        if (transition.onComplete) transition.onComplete();
      }
    }

    if (safeState.handleTransition && safeHandlePivot) {
      const transition = safeState.handleTransition;
      const raw = clamp((now - transition.start) / transition.duration, 0, 1);
      safeHandlePivot.rotation.z = THREE.MathUtils.lerp(
        transition.fromAngle,
        transition.toAngle,
        easeOutCubic(raw)
      );
      if (raw >= 1) {
        safeHandlePivot.rotation.z = transition.toAngle;
        safeState.handleTransition = null;
      }
    }

    const transition = safeState.doorTransition;
    if (!transition || !safeDoorPivot) return;
    const raw = clamp((now - transition.start) / transition.duration, 0, 1);
    const eased = transition.opening ? easeOutCubic(raw) : easeInOutCubic(raw);
    safeState.doorAngle = THREE.MathUtils.lerp(transition.fromAngle, transition.toAngle, eased);
    safeDoorPivot.rotation.y = safeState.doorAngle;
    if (raw >= 1) {
      safeState.doorAngle = transition.toAngle;
      safeDoorPivot.rotation.y = safeState.doorAngle;
      safeState.doorTransition = null;
      if (!transition.opening) {
        safeState.unlocked = false;
        safeState.ringProgress = 0;
        resetSafeCombination();
        ctx.vault.lockVaultMemory();
        if (safeHandlePivot) safeHandlePivot.rotation.z = 0;
      }
      if (upperShelfHitbox) upperShelfHitbox.visible = safeState.doorOpen;
      if (lowerShelfHitbox) lowerShelfHitbox.visible = safeState.doorOpen;
      ctx.album.setAlbumClosedHitboxVisible( safeState.doorOpen && !ctx.album.isAlbumOpen());
      if (safeState.doorOpen && !safeCameraTransition) controls.enabled = true;
    }
  }

  renderer.domElement.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || ctx.letter.isLetterOpen() ||
        (event.target instanceof Element && event.target.closest('#music-btn, #replay-btn, #album-controls, #vault-extra, #letter-overlay'))) {
      albumPointerDown = null;
      doorPointerDown = null;
      safePointerDown = null;
      safeOpenOutsidePointerDown = null;
      return;
    }
    if (safeLockFocused) {
      if (safeRingDrag) return;
      albumPointerDown = null;
      doorPointerDown = null;
      safePointerDown = null;
      safeOpenOutsidePointerDown = null;
      if (safeCameraTransition || safeState.unlockTransition) return;
      setSafeRay(event);
      const ringHit = safeRaycaster.intersectObjects(safeRingHitboxes, false)[0];
      if (ringHit) {
        activeDragRing = safeRingHitboxes.indexOf(ringHit.object);
        safeRingDrag = {
          index: activeDragRing,
          pointerId: event.pointerId,
          lastX: event.clientX,
          totalPixels: 0,
          appliedSteps: 0,
          cancelled: false
        };
        renderer.domElement.setPointerCapture(event.pointerId);
        event.preventDefault();
        return;
      }
      safePointerDown = { x: event.clientX, y: event.clientY, focusedOutside: true };
      return;
    }
    albumPointerDown = { x: event.clientX, y: event.clientY };
    doorPointerDown = ctx.album.isAlbumOpen() ? null : { x: event.clientX, y: event.clientY };
    safePointerDown = ctx.album.isAlbumOpen() ? null : { x: event.clientX, y: event.clientY };
    switchPointerDown = (ctx.album.isAlbumOpen() || ctx.letter.isLetterOpen() || safeLockFocused) ? null : { x: event.clientX, y: event.clientY };
    safeOpenOutsidePointerDown = (safeOpenFocused && !safeLockFocused && !ctx.album.isAlbumOpen() && !ctx.letter.isLetterOpen() && !safeCameraTransition && !safeState.doorTransition)
      ? { x: event.clientX, y: event.clientY }
      : null;
    renderer.domElement.style.cursor = '';
  });

  renderer.domElement.addEventListener('pointerup', (event) => {
    if (safeRingDrag && event.pointerId === safeRingDrag.pointerId) {
      applySafeRingDrag(event);
      const drag = safeRingDrag;
      safeRingDrag = null;
      activeDragRing = -1;
      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }
      if (!drag.cancelled) finishSafeDialing();
      return;
    }

    if (safePointerDown && safePointerDown.focusedOutside) {
      const start = safePointerDown;
      safePointerDown = null;
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8 &&
          !safeCameraTransition && !safeState.unlockTransition) {
        leaveSafeLock();
      }
      return;
    }

    const openOutsideStart = safeOpenOutsidePointerDown;
    safeOpenOutsidePointerDown = null;

    if (safePointerDown) {
      const start = safePointerDown;
      safePointerDown = null;
      const distance = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (!ctx.letter.isLetterOpen() && !ctx.album.isAlbumOpen() && distance < 8 &&
          !(event.target instanceof Element && event.target.closest('#music-btn, #replay-btn, #album-controls, #vault-extra, #letter-overlay'))) {
        setSafeRay(event);
        const safeHit = safeRaycaster.intersectObjects(getSafeClickableObjects(), false)[0];
        if (safeHit) {
          albumPointerDown = null;
          doorPointerDown = null;
          if (safeState.doorTransition) return;
          if (safeHit.object === safeDoorHitbox) {
            toggleSafeDoor();
          } else if (safeState.doorOpen && safeHit.object === upperShelfHitbox &&
              CONFIG.livingRoom.safe.topItem === 'scroll') {
            ctx.letter.setLetterOpen(true);
          } else if (safeState.doorOpen && safeHit.object === lowerShelfHitbox &&
              CONFIG.livingRoom.safe.bottomItem === 'album') {
            ctx.album.beginAlbumOpen();
          }
          return;
        }
      }
    }
    if (switchPointerDown) {
      const swStart = switchPointerDown;
      switchPointerDown = null;
      const swDist = Math.hypot(event.clientX - swStart.x, event.clientY - swStart.y);
      if (!ctx.album.isAlbumOpen() && !ctx.letter.isLetterOpen() && !safeLockFocused && wallSwitchRefs && swDist < 6 &&
          !(event.target instanceof Element && event.target.closest('#music-btn, #replay-btn, #album-controls, #vault-extra, #letter-overlay'))) {
        ctx.setSwitchRay(event);
        const swHit = switchRaycaster.intersectObjects(wallSwitchRefs.hitboxes, false)[0];
        if (swHit && swHit.object.userData.switchId) {
          doorPointerDown = null;
          albumPointerDown = null;
          safePointerDown = null;
          ctx.toggleWallSwitch(swHit.object.userData.switchId);
          return;
        }
      }
    }
    if (doorPointerDown) {
      const start = doorPointerDown;
      doorPointerDown = null;
      const distance = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (!ctx.album.isAlbumOpen() && !ctx.letter.isLetterOpen() && distance < 8 &&
          !(event.target instanceof Element && event.target.closest('#music-btn, #replay-btn, #album-controls, #vault-extra, #letter-overlay'))) {
        setDoorRay(event);
        if (doorHitbox && doorRaycaster.intersectObject(doorHitbox, false).length > 0) {
          albumPointerDown = null;
          toggleDoor();
          return;
        }
      }
    }
    if (albumPointerDown && !ctx.letter.isLetterOpen()) {
      const start = albumPointerDown;
      albumPointerDown = null;
      const deltaX = event.clientX - start.x;
      const deltaY = event.clientY - start.y;
      const distance = Math.hypot(deltaX, deltaY);
      if (ctx.album.isAlbumOpen()) {
        if (ctx.album.isAlbumBusy()) return;
        if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
          ctx.album.turnAlbumPage(deltaX < 0 ? 1 : -1);
          return;
        }
        if (distance >= 8 ||
            (event.target instanceof Element && event.target.closest('#music-btn, #replay-btn, #album-controls, #vault-extra, #letter-overlay'))) {
          return;
        }
        setAlbumRay(event);
        const hit = albumRaycaster.intersectObject(ctx.album.getAlbumOpenHitbox(), false)[0];
        if (!hit) {
          event.preventDefault();
          event.stopPropagation();
          ctx.album.requestAlbumClose();
        } else {
          const localPoint = ctx.album.getAlbumRoot().worldToLocal(hit.point.clone());
          ctx.album.turnAlbumPage(localPoint.x < 0 ? -1 : 1);
        }
        return;
      }
      if (distance < 8 &&
          !(event.target instanceof Element && event.target.closest('#music-btn, #replay-btn, #album-controls, #vault-extra, #letter-overlay'))) {
        setAlbumRay(event);
        if (safeState.doorOpen && !safeState.doorTransition &&
            albumRaycaster.intersectObject(ctx.album.getAlbumClosedHitbox(), false).length > 0) {
          ctx.album.beginAlbumOpen();
          return;
        }
      }
    }
    if (openOutsideStart && safeOpenFocused && !safeCameraTransition && !safeState.doorTransition &&
        !ctx.letter.isLetterOpen() && !ctx.album.isAlbumOpen() &&
        !(event.target instanceof Element && event.target.closest('#music-btn, #replay-btn, #album-controls, #vault-extra, #letter-overlay')) &&
        Math.hypot(event.clientX - openOutsideStart.x, event.clientY - openOutsideStart.y) < 8) {
      leaveSafeOpenView();
    }
  });

  renderer.domElement.addEventListener('pointercancel', (event) => {
    if (safeRingDrag && event.pointerId !== safeRingDrag.pointerId) return;
    albumPointerDown = null;
    doorPointerDown = null;
    safePointerDown = null;
    switchPointerDown = null;
    safeOpenOutsidePointerDown = null;
    safeRingDrag = null;
    activeDragRing = -1;
    if (renderer.domElement.hasPointerCapture(event.pointerId)) {
      renderer.domElement.releasePointerCapture(event.pointerId);
    }
  });

  let lastSafeHoverMs = 0;
  function setCanvasCursor(value) {
    if (renderer.domElement.style.cursor !== value) {
      renderer.domElement.style.cursor = value;
    }
  }

  renderer.domElement.addEventListener('pointermove', (event) => {
    if (safeRingDrag) {
      applySafeRingDrag(event);
      setCanvasCursor('ew-resize');
      return;
    }
    if (ctx.isOrbitDragging?.() || event.buttons !== 0) {
      setCanvasCursor('');
      return;
    }
    const nowMs = performance.now();
    if (nowMs - lastSafeHoverMs < 45) return;
    lastSafeHoverMs = nowMs;
    if (safeLockFocused) {
      if (ctx.letter.isLetterOpen() || ctx.album.isAlbumOpen() || safeCameraTransition || safeState.unlockTransition) {
        setCanvasCursor('');
        return;
      }
      setSafeRay(event);
      const overRing = safeRaycaster.intersectObjects(safeRingHitboxes, false).length > 0;
      setCanvasCursor(overRing ? 'ew-resize' : '');
      return;
    }
    if (ctx.letter.isLetterOpen() || ctx.album.isAlbumOpen() || albumPointerDown ||
        doorPointerDown || safePointerDown || switchPointerDown) {
      setCanvasCursor('');
      return;
    }
    setAlbumRay(event);
    setDoorRay(event);
    setSafeRay(event);
    ctx.setSwitchRay(event);
    const safeHits = safeRaycaster.intersectObjects(getSafeClickableObjects(), false);
    const overSafe = safeHits.length > 0;
    const overAlbum = safeState.doorOpen && !safeState.doorTransition && ctx.album.getAlbumClosedHitbox() &&
      albumRaycaster.intersectObject(ctx.album.getAlbumClosedHitbox(), false).length > 0;
    const overDoor = doorHitbox && doorRaycaster.intersectObject(doorHitbox, false).length > 0;
    const overSwitch = wallSwitchRefs && switchRaycaster.intersectObjects(wallSwitchRefs.hitboxes, false).length > 0;
    setCanvasCursor(overSafe || overAlbum || overDoor || overSwitch ? 'pointer' : '');
  });

  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || ctx.letter.isLetterOpen() || ctx.album.isAlbumOpen()) return;
    if (safeLockFocused) {
      event.preventDefault();
      leaveSafeLock();
    } else if (safeOpenFocused) {
      event.preventDefault();
      leaveSafeOpenView();
    } else if (safeState.doorOpen && !safeState.doorTransition) {
      event.preventDefault();
      toggleSafeDoor();
    }
  });


  function resetForReplay(cameraAlreadyRestored) {
    if (!cameraAlreadyRestored && safeSavedCamera) {
      camera.position.copy(safeSavedCamera.position);
      controls.target.copy(safeSavedCamera.target);
      camera.up.set(0, 1, 0);
      camera.lookAt(safeSavedCamera.target);
    }
    if (safeSavedCamera) {
      controls.minDistance = safeSavedCamera.minDistance;
      safeSavedCamera = null;
    }
    safeCameraTransition = null;
    safeLockFocused = false;
    safeOpenFocused = false;
    safeOpenOutsidePointerDown = null;
    safeRingDrag = null;
    activeDragRing = -1;
    safeState.unlockTransition = null;
    safeState.handleTransition = null;
    safeState.doorTransition = null;
    safeState.doorOpen = false;
    safeState.doorAngle = 0;
    safeState.unlocked = false;
    safeState.ringProgress = 0;
    if (safeDoorPivot) safeDoorPivot.rotation.y = 0;
    if (safeHandlePivot) safeHandlePivot.rotation.z = 0;
    if (safeHandleGlow) safeHandleGlow.visible = true;
    if (safeHandleSparkles) safeHandleSparkles.visible = true;
    if (upperShelfHitbox) upperShelfHitbox.visible = false;
    if (lowerShelfHitbox) lowerShelfHitbox.visible = false;
    resetSafeCombination();
    controls.enabled = true;
  }

  return {
    positionSafeContents,
    resetSafeCombination,
    toggleSafeDoor,
    leaveSafeLock,
    leaveSafeOpenView,
    clearSafeOpenFocus,
    playSafeLatchSound,
    updateDoorMotion,
    updateSafeMotion,
    resetForReplay,
    isSafeLockFocused: () => safeLockFocused,
    isSafeOpenFocused: () => safeOpenFocused,
    hasSafeCameraTransition: () => Boolean(safeCameraTransition)
  };
}
