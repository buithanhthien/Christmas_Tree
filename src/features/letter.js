export function createLetterFeature(ctx) {
  const { renderer, controls } = ctx;
  let letterIsOpen = false;
  let letterAudioContext = null;

  const letterOverlay = document.getElementById('letter-overlay');
  const letterSheet = letterOverlay.querySelector('.letter-sheet');
  const letterCloseButton = document.getElementById('letter-close');
  renderer.domElement.tabIndex = 0;

  async function playLetterSound(isOpening) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      console.warn('Trình duyệt không hỗ trợ Web Audio cho hiệu ứng cuộn thư.');
      return;
    }

    try {
      if (!letterAudioContext) {
        letterAudioContext = new AudioContextClass();
      }
      if (letterAudioContext.state !== 'running') {
        await letterAudioContext.resume();
      }
      if (letterAudioContext.state !== 'running') {
        throw new Error('AudioContext chưa chuyển sang trạng thái phát.');
      }

      const now = letterAudioContext.currentTime;
      const rustleDuration = isOpening ? 0.28 : 0.18;
      const noiseBuffer = letterAudioContext.createBuffer(
        1,
        Math.ceil(letterAudioContext.sampleRate * rustleDuration),
        letterAudioContext.sampleRate
      );
      const noiseData = noiseBuffer.getChannelData(0);
      for (let i = 0; i < noiseData.length; i++) {
        noiseData[i] = (Math.random() * 2 - 1) * (1 - i / noiseData.length);
      }

      const noiseSource = letterAudioContext.createBufferSource();
      const bandpass = letterAudioContext.createBiquadFilter();
      const rustleGain = letterAudioContext.createGain();
      noiseSource.buffer = noiseBuffer;
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(isOpening ? 1050 : 780, now);
      bandpass.Q.setValueAtTime(0.75, now);
      rustleGain.gain.setValueAtTime(0.0001, now);
      rustleGain.gain.linearRampToValueAtTime(isOpening ? 0.055 : 0.038, now + 0.035);
      rustleGain.gain.exponentialRampToValueAtTime(0.0001, now + rustleDuration);
      noiseSource.connect(bandpass);
      bandpass.connect(rustleGain);
      rustleGain.connect(letterAudioContext.destination);
      noiseSource.start(now);
      noiseSource.stop(now + rustleDuration + 0.01);

      const frequencies = isOpening ? [523.25, 659.25, 783.99] : [392.0];
      frequencies.forEach((frequency, index) => {
        const oscillator = letterAudioContext.createOscillator();
        const toneGain = letterAudioContext.createGain();
        const start = now + (isOpening ? index * 0.035 : 0);
        const duration = isOpening ? 0.48 : 0.30;
        oscillator.type = isOpening ? 'sine' : 'triangle';
        oscillator.frequency.setValueAtTime(frequency, start);
        if (!isOpening) {
          oscillator.frequency.exponentialRampToValueAtTime(329.63, start + duration);
        }
        toneGain.gain.setValueAtTime(0.0001, start);
        toneGain.gain.linearRampToValueAtTime(isOpening ? 0.022 : 0.024, start + 0.045);
        toneGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        oscillator.connect(toneGain);
        toneGain.connect(letterAudioContext.destination);
        oscillator.start(start);
        oscillator.stop(start + duration + 0.02);
      });
    } catch (error) {
      console.warn('Không thể phát âm thanh cuộn thư:', error);
    }
  }

  function setLetterOpen(open) {
    if (letterIsOpen === open) return;
    if (open && !ctx.vault.renderVaultLetter()) return;
    letterIsOpen = open;
    controls.enabled = !open;
    letterOverlay.classList.toggle('is-open', open);
    letterOverlay.setAttribute('aria-hidden', String(!open));
    if (open) {
      letterSheet.focus({ preventScroll: true });
      void playLetterSound(true);
    } else {
      void playLetterSound(false);
      renderer.domElement.focus({ preventScroll: true });
    }
  }



  letterCloseButton.addEventListener('click', (event) => {
    event.stopPropagation();
    setLetterOpen(false);
  });
  ['pointerdown', 'pointerup'].forEach((type) => {
    letterOverlay.addEventListener(type, (event) => {
      event.stopPropagation();
    });
  });
  letterOverlay.addEventListener('click', (event) => {
    event.stopPropagation();
    if (event.target === letterOverlay) setLetterOpen(false);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && letterIsOpen) {
      event.preventDefault();
      setLetterOpen(false);
    }
  });

  return {
    setLetterOpen,
    playLetterSound,
    isLetterOpen: () => letterIsOpen,
    getAudioContext: () => letterAudioContext,
    setAudioContext: (audioCtx) => {
      letterAudioContext = audioCtx;
    }
  };
}
