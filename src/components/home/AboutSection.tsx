import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import HobbyIllustration, { type Hobby } from "./HobbyIllustration";
import lakeImg from "@/assets/photography-mountain-lake.webp";
import pondImg from "@/assets/photography-garden-pond.webp";
import catImg from "@/assets/photography-sleeping-cat.webp";
import woodsImg from "@/assets/photography-misty-woods.webp";
import saxophoneImg from "@/assets/saxophone.png";
import soccerImg from "@/assets/soccer-action.png";
import soccerRedImg from "@/assets/soccer-red-jersey.webp";
import soccerBlueImg from "@/assets/soccer-blue-jersey.webp";
import soccerNcssmImg from "@/assets/soccer-ncssm.webp";

import musicEnsembleImg from "@/assets/music-ensemble.webp";
import musicGuitarImg from "@/assets/music-guitar.webp";
import musicPianoImg from "@/assets/music-piano.webp";

const interests: { hobby: Hobby; photos: { src: string; alt: string; position?: string }[]; description: string }[] = [
  {
    hobby: "Soccer",
    photos: [
      { src: soccerImg, alt: "Andy playing soccer" },
      { src: soccerRedImg, alt: "Youth soccer game with a red jersey and a yellow ball", position: "65% center" },
      { src: soccerBlueImg, alt: "Youth soccer game with a blue jersey and a red ball" },
      { src: soccerNcssmImg, alt: "NCSSM soccer player dribbling past a defender" },
    ],
    description:
      "I’ve been playing since I was five, and today I play for Duke Club Soccer. The field has always felt like a second home.",
  },
  {
    hobby: "Photography",
    photos: [
      { src: lakeImg, alt: "Clouds and mountains reflected in a lake", position: "center 52%" },
      { src: pondImg, alt: "A stone bridge over a pond surrounded by trees", position: "center 66%" },
      { src: catImg, alt: "A black-and-white cat asleep on a yellow ledge" },
      { src: woodsImg, alt: "Two people walking through misty woods", position: "center bottom" },
    ],
    description: "I like taking photos of nature and animals on my phone. It’s a hobby that helps me appreciate the little things around me and gives me something to look back on.",
  },
  {
    hobby: "Music",
    photos: [
      { src: saxophoneImg, alt: "Playing the saxophone" },
      { src: musicEnsembleImg, alt: "Saxophone section performing in a concert band", position: "67% center" },
      { src: musicGuitarImg, alt: "Playing acoustic guitar at a group performance", position: "center 42%" },
      { src: musicPianoImg, alt: "Playing a grand piano at a recital", position: "60% center" },
    ],
    description:
      "I’ve played piano, guitar, and both alto and tenor saxophone. Glazunov’s Saxophone Concerto is still one of my favorite pieces I’ve learned.",
  },
];

function HobbyCard({ interest, index }: { interest: (typeof interests)[number]; index: number }) {
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [currentPhoto, setCurrentPhoto] = useState(0);
  const [autoplay, setAutoplay] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const revealed = pinned || hovered;
  const photoCount = interest.photos.length;
  const hasGallery = photoCount > 1;
  const photo = interest.photos[currentPhoto];

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setAutoplay(!motion.matches);
    motion.addEventListener("change", updateMotion);
    return () => motion.removeEventListener("change", updateMotion);
  }, []);

  useEffect(() => {
    if (!revealed || !hasGallery || !autoplay) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setCurrentPhoto((currentPhoto + 1) % photoCount);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [autoplay, currentPhoto, hasGallery, photoCount, revealed]);

  function stepPhoto(direction: number) {
    setCurrentPhoto((current) => (current + direction + photoCount) % photoCount);
  }

  return (
  <div
      className="hobby-frame-mount relative mt-4 min-w-0"
    onPointerEnter={(event) => {
      if (event.pointerType === "mouse" && window.matchMedia("(hover: hover)").matches) setHovered(true);
    }}
    onPointerLeave={(event) => {
      if (event.pointerType === "mouse") setHovered(false);
    }}
    onKeyDown={(event) => {
      if (event.key === "Escape") {
        const trigger = event.currentTarget.querySelector("button");
        trigger?.focus();
        setPinned(false);
        setHovered(false);
      }
    }}
  >
    <span className="gallery-frame-hanger" aria-hidden="true" />
    <button
      type="button"
      aria-label={`${interest.hobby}: ${pinned ? "close photos and story" : "keep photos and story open"}`}
      aria-expanded={revealed}
      aria-controls={`interest-caption-${index}`}
      onClick={() => { setPinned((current) => !current); setHovered(false); }}
      data-revealed={revealed}
      className="hobby-card flex flex-col w-full min-w-0 rounded-2xl text-left"
    >
      <span className="hobby-photo-frame relative block w-full shrink-0 aspect-[5/4]">
        <span className="hobby-photo-mat absolute inset-1.5 overflow-hidden">
          <span className={`absolute inset-0 transition-opacity duration-300 ${revealed ? "opacity-0 delay-150" : "opacity-100 delay-0"}`}>
            <HobbyIllustration hobby={interest.hobby} />
          </span>
          {interest.photos.map(({ src }, photoIndex) => (
            <img key={src} src={src} alt={photoIndex === currentPhoto ? photo.alt : ""}
              loading="lazy" aria-hidden={!revealed || photoIndex !== currentPhoto}
              style={{ objectPosition: interest.photos[photoIndex].position }}
              className={`absolute inset-0 w-full h-full object-cover motion-safe:transition-opacity motion-safe:duration-300 ${revealed && photoIndex === currentPhoto ? "opacity-100" : "opacity-0"}`}
            />
          ))}
        </span>
      </span>
      <span className="block w-full text-center text-sm tracking-[0.2em] uppercase text-muted-foreground mt-4">{interest.hobby}</span>
      <span
        id={`interest-caption-${index}`}
        aria-hidden={!revealed}
        className={`block mt-3 text-base leading-relaxed text-muted-foreground transition-opacity duration-300 ${revealed ? "opacity-100 delay-150" : "opacity-0 delay-0"}`}
      >
        {interest.description}
      </span>
    </button>
    {hasGallery && revealed && (
      <div role="group" aria-label={`${interest.hobby} photo controls`}
        className="pointer-events-none absolute inset-x-0 top-0 flex aspect-[5/4] items-center justify-between px-3 text-white">
        <button type="button" aria-label="Previous photo" onClick={() => stepPhoto(-1)}
          className="pointer-events-auto rounded-full border border-white/25 bg-black/60 p-2.5 hover:bg-black/80">
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <span aria-live={autoplay ? "off" : "polite"} className="sr-only">
          Photo {currentPhoto + 1} of {interest.photos.length}
        </span>
        <button type="button" aria-label="Next photo" onClick={() => stepPhoto(1)}
          className="pointer-events-auto rounded-full border border-white/25 bg-black/60 p-2.5 hover:bg-black/80">
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    )}
  </div>
  );
}

const AboutSection = () => {
  return (
  <section id="about" className="scroll-mt-10 lg:scroll-mt-[-2.5rem] pt-[3.75rem] md:pt-[4.25rem] space-y-8">
    <h2 className="room-title-plaque text-4xl md:text-5xl font-bold tracking-tight text-foreground animate-slide-up">
      About
    </h2>
    <p className="text-muted-foreground text-lg md:text-xl leading-relaxed animate-slide-up stagger-2">
      Soccer, music, and photography are just a few of my hobbies outside of classes and code. Sometimes, they even turn into projects! They keep me creative, curious, and open to new experiences.
    </p>
    <div>
      <p className="mb-4 text-base font-semibold text-foreground sm:text-lg">
        <span className="hidden [@media(hover:hover)]:inline">
          Hover over a card to see photos.
          <span className="mt-1 block text-sm font-normal text-muted-foreground">
            Click to keep it open. Click again to close.
          </span>
        </span>
        <span className="[@media(hover:hover)]:hidden">
          Tap a card to see photos. Tap again to close it.
        </span>
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {interests.map((interest, index) => (
          <HobbyCard key={interest.hobby} interest={interest} index={index} />
        ))}
      </div>
    </div>
  </section>
  );
};

export default AboutSection;
