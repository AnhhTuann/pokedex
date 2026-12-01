import { useEffect, useRef, useState } from 'react';
import { AudioLines, Pause, Play, Square, Volume2 } from 'lucide-react';
import styles from '../../styles/features/PokemonDetailDialog.module.scss';

export function PokedexVoice({ description, cry }: { description?: string | null; cry?: string | null }) {
  const [speech, setSpeech] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [playingCry, setPlayingCry] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const utterance = useRef<SpeechSynthesisUtterance | undefined>(undefined);
  const audio = useRef<HTMLAudioElement>(null);
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  const canRead = Boolean(synth && description && typeof SpeechSynthesisUtterance !== 'undefined');

  useEffect(() => () => {
    if (utterance.current) {
      utterance.current.onend = null;
      utterance.current.onerror = null;
      synth?.cancel();
    }
  }, [synth]);

  function stop() {
    if (utterance.current) {
      utterance.current.onend = null;
      utterance.current.onerror = null;
      utterance.current = undefined;
    }
    synth?.cancel();
    setSpeech('idle');
  }

  function speak() {
    if (!synth || !description) return;
    if (speech === 'playing') {
      synth.pause();
      setSpeech('paused');
    } else if (speech === 'paused') {
      synth.resume();
      setSpeech('playing');
    } else {
      audio.current?.pause();
      const entry = new SpeechSynthesisUtterance(description.replace(/[\n\f]/g, ' '));
      const voices = synth.getVoices().filter(voice => voice.lang.toLowerCase().startsWith('en'));
      entry.voice = voices.find(voice => /google uk english female|google us english|zira/i.test(voice.name)) ?? voices[0] ?? null;
      entry.lang = 'en';
      entry.rate = 0.9;
      entry.onend = () => { utterance.current = undefined; setSpeech('idle'); };
      entry.onerror = () => { utterance.current = undefined; setSpeech('idle'); setAudioError(true); };
      utterance.current = entry;
      setAudioError(false);
      setSpeech('playing');
      synth.speak(entry);
    }
  }

  function playCry() {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    if (speech !== 'idle') stop();
    setAudioError(false);
    player.volume = 0.5;
    void player.play().catch(error => { if (error.name !== 'AbortError') setAudioError(true); });
  }

  if (!canRead && !cry) return null;
  return (
    <section className={styles.voicePanel}>
      <h3><AudioLines size={16} aria-hidden="true" /> Pokédex voice entry</h3>
      <div className={styles.voiceActions}>
        {canRead && <button type="button" className={styles.smallButton} onClick={speak}>
          {speech === 'playing' ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          {speech === 'playing' ? 'Pause entry' : speech === 'paused' ? 'Resume entry' : 'Read entry'}
        </button>}
        {speech !== 'idle' && <button type="button" className={styles.iconButton} aria-label="Stop entry" onClick={stop}><Square size={14} aria-hidden="true" /></button>}
        {cry && <>
          <audio ref={audio} preload="none" src={cry} onPlay={() => setPlayingCry(true)} onPause={() => setPlayingCry(false)}
            onEnded={() => setPlayingCry(false)} onError={() => { setPlayingCry(false); setAudioError(true); }} />
          <button type="button" className={styles.smallButton} onClick={playCry} aria-pressed={playingCry}>
            {playingCry ? <Pause size={14} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
            {playingCry ? 'Pause cry' : 'Play cry'}
          </button>
        </>}
      </div>
      {audioError && <small className={styles.muted} role="status">Audio is unavailable.</small>}
    </section>
  );
}
