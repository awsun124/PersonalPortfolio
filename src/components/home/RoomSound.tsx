import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";

function createTrack(context: AudioContext, path: string) {
  const audio = new Audio(path);
  audio.loop = true;

  const gain = context.createGain();
  gain.gain.value = 0;
  context.createMediaElementSource(audio).connect(gain).connect(context.destination);
  return { audio, gain };
}

function createRoomAudio() {
  const context = new AudioContext();
  const rain = createTrack(context, "/audio/room-rain.mp3");
  const birds = createTrack(context, "/audio/room-birdsong.mp3");
  return { context, rain, birds };
}

export default function RoomSound({ windowOpen }: { windowOpen: boolean }) {
  const audio = useRef<ReturnType<typeof createRoomAudio> | null>(null);
  const playbackRequest = useRef(0);
  const [enabled, setEnabled] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!audio.current || !enabled) return;

    const { context, rain, birds } = audio.current;
    rain.gain.gain.setTargetAtTime(windowOpen ? 0 : .24, context.currentTime, .16);
    birds.gain.gain.setTargetAtTime(windowOpen ? .14 : 0, context.currentTime, .16);
  }, [enabled, windowOpen]);

  useEffect(() => () => {
    ++playbackRequest.current;
    if (!audio.current) return;
    const { context, rain, birds } = audio.current;
    rain.audio.pause();
    birds.audio.pause();
    void context.close();
    audio.current = null;
  }, []);

  async function toggle() {
    const request = ++playbackRequest.current;
    setUnavailable(false);
    if (enabled) {
      audio.current?.rain.audio.pause();
      audio.current?.birds.audio.pause();
      setEnabled(false);
      return;
    }

    try {
      audio.current ??= createRoomAudio();
      const { context, rain, birds } = audio.current;
      rain.gain.gain.cancelScheduledValues(context.currentTime);
      birds.gain.gain.cancelScheduledValues(context.currentTime);
      rain.gain.gain.value = 0;
      birds.gain.gain.value = 0;
      setEnabled(true);
      await Promise.all([context.resume(), rain.audio.play(), birds.audio.play()]);
    } catch {
      if (request !== playbackRequest.current) return;
      audio.current?.rain.audio.pause();
      audio.current?.birds.audio.pause();
      setEnabled(false);
      setUnavailable(true);
    }
  }

  return (
    <button type="button" className="site-theme-toggle room-sound-toggle" aria-pressed={enabled} onClick={toggle}>
      {enabled ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
      {unavailable ? "Retry room sound" : "Room sound"}
    </button>
  );
}
