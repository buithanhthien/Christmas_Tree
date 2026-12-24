import { CONFIG } from '../config.js?v=perf-lite-1';

export function createMusicController() {
  let musicAudioContext = null;
  let musicMasterGain = null;
  let musicCompressor = null;
  let sleighBellBuffer = null;
  let musicTimer = null;
  let musicSuspendTimer = null;
  let musicNoteIndex = 0;
  let musicBeatPosition = 0;
  let nextMusicNoteTime = 0;
  let musicEnabled = false;
  let userPausedMusic = false;
  const musicUnlockEvents = ['pointerdown', 'click', 'keydown', 'touchstart'];
  const musicButton = document.getElementById('music-btn');
  const musicLabel = musicButton.querySelector('.label');

  function updateMusicButton(enabled) {
    musicButton.setAttribute('aria-pressed', String(enabled));
    musicButton.setAttribute(
      'aria-label',
      enabled ? 'Tắt nhạc Giáng sinh' : 'Bật nhạc Giáng sinh'
    );
    musicButton.title = enabled ? 'Tắt nhạc Giáng sinh' : 'Bật nhạc Giáng sinh';
  }

  function playMusicTone(midiNote, startTime, duration, volume, waveform, octaveLevel = 0.12) {
    const frequency = 440 * Math.pow(2, (midiNote - 69) / 12);
    const voice = musicAudioContext.createGain();
    const octaveGain = musicAudioContext.createGain();
    const oscillator = musicAudioContext.createOscillator();
    const octaveOscillator = musicAudioContext.createOscillator();
    const attack = Math.min(0.018, duration * 0.25);
    const endTime = startTime + duration;

    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, startTime);
    octaveOscillator.type = 'sine';
    octaveOscillator.frequency.setValueAtTime(frequency * 2, startTime);

    voice.gain.setValueAtTime(0.0001, startTime);
    voice.gain.linearRampToValueAtTime(volume, startTime + attack);
    voice.gain.exponentialRampToValueAtTime(
      0.0001,
      startTime + Math.max(attack + 0.01, duration * 0.82)
    );
    octaveGain.gain.setValueAtTime(octaveLevel, startTime);

    oscillator.connect(voice);
    octaveOscillator.connect(octaveGain);
    octaveGain.connect(voice);
    voice.connect(musicMasterGain);

    oscillator.onended = () => {
      oscillator.disconnect();
      octaveOscillator.disconnect();
      octaveGain.disconnect();
      voice.disconnect();
    };
    oscillator.start(startTime);
    octaveOscillator.start(startTime);
    oscillator.stop(endTime);
    octaveOscillator.stop(endTime);
  }

  function createSleighBellBuffer() {
    if (sleighBellBuffer) return sleighBellBuffer;

    const frameCount = Math.floor(
      musicAudioContext.sampleRate * CONFIG.music.sleighBellDuration
    );
    sleighBellBuffer = musicAudioContext.createBuffer(
      1,
      frameCount,
      musicAudioContext.sampleRate
    );
    const samples = sleighBellBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = Math.random() * 2 - 1;
    }
    return sleighBellBuffer;
  }

  function playSleighBell(startTime, volume) {
    const source = musicAudioContext.createBufferSource();
    const highpass = musicAudioContext.createBiquadFilter();
    const bandpass = musicAudioContext.createBiquadFilter();
    const envelope = musicAudioContext.createGain();
    const endTime = startTime + CONFIG.music.sleighBellDuration;

    source.buffer = createSleighBellBuffer();
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(5400, startTime);
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(8200, startTime);
    bandpass.Q.setValueAtTime(0.9, startTime);

    envelope.gain.setValueAtTime(0.0001, startTime);
    envelope.gain.linearRampToValueAtTime(volume, startTime + 0.004);
    envelope.gain.exponentialRampToValueAtTime(
      0.0001,
      startTime + CONFIG.music.sleighBellDuration * 0.9
    );

    source.connect(highpass);
    highpass.connect(bandpass);
    bandpass.connect(envelope);
    envelope.connect(musicMasterGain);
    source.onended = () => {
      source.disconnect();
      highpass.disconnect();
      bandpass.disconnect();
      envelope.disconnect();
    };
    source.start(startTime);
    source.stop(endTime);
  }

  function scheduleMusicAccompaniment(startTime, beats) {
    const beatDuration = 60 / CONFIG.music.tempo;
    const halfBeatCount = Math.round(beats * 2);

    for (let step = 0; step < halfBeatCount; step++) {
      const beatPosition = musicBeatPosition + step * 0.5;
      const eventTime = startTime + step * beatDuration * 0.5;
      const chord = CONFIG.music.chords[
        Math.floor(beatPosition / 4) % CONFIG.music.chords.length
      ];
      const backingLevel = chord[4];
      const bellLevel = chord[5];
      const isQuarterBeat = Math.round(beatPosition * 2) % 2 === 0;
      const barBeat = Math.floor(beatPosition) % 4;
      const bassNote = isQuarterBeat ? chord[0] : chord[0] + 7;

      playMusicTone(
        bassNote,
        eventTime,
        beatDuration * 0.32,
        CONFIG.music.bassVolume * backingLevel * (isQuarterBeat ? 1 : 0.58),
        'sine',
        0
      );

      if (isQuarterBeat) {
        if (barBeat === 0 || barBeat === 2) {
          for (const note of chord.slice(1, 4)) {
            playMusicTone(
              note,
              eventTime,
              beatDuration * 0.34,
              CONFIG.music.harmonyVolume * backingLevel,
              'sine',
              0
            );
          }
        }
        if (CONFIG.music.sleighBellsEnabled && bellLevel > 0) {
          const accent = barBeat === 0 ? 1 : 0.76;
          playSleighBell(
            eventTime,
            CONFIG.music.sleighBellVolume * bellLevel * accent
          );
        }
      }
    }
  }

  function scheduleMusicNotes() {
    if (!musicEnabled || !musicAudioContext || musicAudioContext.state !== 'running') {
      return;
    }

    const lookAhead = 0.35;
    while (nextMusicNoteTime < musicAudioContext.currentTime + lookAhead) {
      const [midiNote, beats] = CONFIG.music.melody[musicNoteIndex];
      const beatDuration = 60 / CONFIG.music.tempo * beats;
      if (midiNote !== null) {
        playMusicTone(
          midiNote,
          nextMusicNoteTime,
          beatDuration * CONFIG.music.staccato,
          CONFIG.music.melodyVolume,
          'triangle',
          0.14
        );
      }
      scheduleMusicAccompaniment(nextMusicNoteTime, beats);
      nextMusicNoteTime += beatDuration;
      musicBeatPosition += beats;
      musicNoteIndex = (musicNoteIndex + 1) % CONFIG.music.melody.length;
      if (musicNoteIndex === 0) {
        musicBeatPosition = 0;
        nextMusicNoteTime += CONFIG.music.phraseGapSeconds;
      }
    }
  }

  async function startMusic({ silentIfBlocked = false } = {}) {
    if (musicEnabled) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      musicButton.disabled = true;
      musicLabel.textContent = 'Unavailable';
      musicButton.title = 'Web Audio không được trình duyệt hỗ trợ.';
      removeMusicUnlockListeners();
      return;
    }

    try {
      if (!musicAudioContext) {
        musicAudioContext = new AudioContextClass();
        musicMasterGain = musicAudioContext.createGain();
        musicCompressor = musicAudioContext.createDynamicsCompressor();
        musicCompressor.threshold.setValueAtTime(-18, musicAudioContext.currentTime);
        musicCompressor.knee.setValueAtTime(16, musicAudioContext.currentTime);
        musicCompressor.ratio.setValueAtTime(3.5, musicAudioContext.currentTime);
        musicCompressor.attack.setValueAtTime(0.004, musicAudioContext.currentTime);
        musicCompressor.release.setValueAtTime(0.18, musicAudioContext.currentTime);
        musicMasterGain.gain.setValueAtTime(0.0001, musicAudioContext.currentTime);
        musicMasterGain.connect(musicCompressor);
        musicCompressor.connect(musicAudioContext.destination);
      }
      if (musicSuspendTimer !== null) {
        window.clearTimeout(musicSuspendTimer);
        musicSuspendTimer = null;
      }
      if (musicAudioContext.state !== 'running') {
        await musicAudioContext.resume();
      }
      if (musicAudioContext.state !== 'running') {
        throw new Error('AudioContext chưa chuyển sang trạng thái phát.');
      }
      if (musicEnabled) return;

      musicEnabled = true;
      updateMusicButton(true);
      const now = musicAudioContext.currentTime;
      musicMasterGain.gain.cancelScheduledValues(now);
      musicMasterGain.gain.setValueAtTime(
        Math.max(0.0001, musicMasterGain.gain.value),
        now
      );
      musicMasterGain.gain.setTargetAtTime(
        CONFIG.music.masterVolume,
        now,
        CONFIG.music.fadeSeconds / 3
      );
      musicNoteIndex = 0;
      musicBeatPosition = 0;
      nextMusicNoteTime = now + 0.04;
      scheduleMusicNotes();
      musicTimer = window.setInterval(scheduleMusicNotes, 100);
      removeMusicUnlockListeners();
    } catch (error) {
      musicEnabled = false;
      updateMusicButton(false);
      if (!silentIfBlocked) {
        musicButton.title = `Không thể khởi tạo âm thanh: ${error.message}`;
      }
    }
  }

  function stopMusic() {
    musicEnabled = false;
    updateMusicButton(false);
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
    if (!musicAudioContext || !musicMasterGain) return;

    const now = musicAudioContext.currentTime;
    const fadeEnd = now + CONFIG.music.fadeSeconds;
    musicMasterGain.gain.cancelScheduledValues(now);
    musicMasterGain.gain.setValueAtTime(
      Math.max(0.0001, musicMasterGain.gain.value),
      now
    );
    musicMasterGain.gain.linearRampToValueAtTime(0.0001, fadeEnd);

    if (musicSuspendTimer !== null) {
      window.clearTimeout(musicSuspendTimer);
    }
    musicSuspendTimer = window.setTimeout(async () => {
      if (!musicEnabled && musicAudioContext.state === 'running') {
        try {
          await musicAudioContext.suspend();
        } catch (error) {
          musicButton.title = `Không thể tạm dừng âm thanh: ${error.message}`;
        }
      }
      musicSuspendTimer = null;
    }, CONFIG.music.fadeSeconds * 1000 + 50);
  }

  function removeMusicUnlockListeners() {
    for (const eventName of musicUnlockEvents) {
      window.removeEventListener(eventName, handleMusicUnlock);
    }
  }

  function handleMusicUnlock(event) {
    if (event.target instanceof Element && event.target.closest('#music-btn')) {
      return;
    }
    if (!musicEnabled && !userPausedMusic) {
      void startMusic({ silentIfBlocked: true });
    }
  }

  for (const eventName of musicUnlockEvents) {
    window.addEventListener(eventName, handleMusicUnlock);
  }

  musicButton.addEventListener('click', () => {
    if (musicEnabled) {
      userPausedMusic = true;
      stopMusic();
    } else {
      userPausedMusic = false;
      void startMusic();
    }
  });


  return {
    startMusic,
    stopMusic,
    getAudioContext: () => musicAudioContext
  };
}
