"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CHANNELS, channelForPath } from "@/lib/channels";
import { useSettings } from "@/lib/settings";
import ControlPanel from "./control-panel";
import Magnet from "./magnet";
import { createSignal, prefersStill, ramp, type Signal } from "./signal";
import { SetSound } from "./sound";
import TubeCanvas from "./tube-canvas";

type SetControls = { degauss: () => void; setBaseSnow: (level: number) => void };

const SetContext = createContext<SetControls>({ degauss: () => {}, setBaseSnow: () => {} });

export const useTelevision = () => useContext(SetContext);

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

const GLITCH_EVERY_MS = 9000;

export default function Television({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const channel = channelForPath(pathname);
  const { volume, picture } = useSettings();

  const [power, setPower] = useState(true);
  const [stained, setStained] = useState(false);
  const [osdKey, setOsdKey] = useState(0);

  const tubeRef = useRef<HTMLDivElement>(null);
  const pictureRef = useRef<HTMLElement>(null);
  const warpRef = useRef<SVGFEDisplacementMapElement>(null);
  const signal = useRef<Signal>(createSignal());
  const sound = useRef<SetSound | null>(null);
  const tunedPath = useRef(pathname);
  const warping = useRef(false);

  const play = useCallback((cue: (sound: SetSound) => void) => {
    if (sound.current) cue(sound.current);
  }, []);

  useEffect(() => {
    sound.current ??= new SetSound();
    const apply = () => sound.current?.setVolume(power ? volume : "off");
    if (navigator.userActivation?.hasBeenActive ?? true) {
      apply();
      return;
    }
    window.addEventListener("pointerdown", apply, { once: true });
    window.addEventListener("keydown", apply, { once: true });
    return () => {
      window.removeEventListener("pointerdown", apply);
      window.removeEventListener("keydown", apply);
    };
  }, [volume, power]);

  const warp = useCallback(async (duration: number, peak: number) => {
    const target = pictureRef.current;
    if (!target || warping.current || prefersStill()) return;
    warping.current = true;
    target.style.filter = "url(#warp)";
    await ramp(duration, (remaining) => {
      const wobble = Math.sin(remaining * duration * 0.045);
      warpRef.current?.setAttribute("scale", String(peak * remaining * wobble));
    });
    target.style.filter = "";
    warping.current = false;
  }, []);

  const degauss = useCallback(() => {
    const live = signal.current;
    const before = live.stains;
    play((s) => s.degauss());
    setStained(false);
    if (prefersStill()) {
      live.stains = [];
      live.draw();
      return;
    }
    void warp(1100, 46);
    void ramp(1200, (remaining) => {
      live.degauss = remaining * remaining;
      live.stains = before.map((stain) => ({ ...stain, strength: stain.strength * remaining }));
      live.draw();
    }).then(() => {
      live.stains = [];
      live.draw();
    });
  }, [play, warp]);

  const setBaseSnow = useCallback((level: number) => {
    signal.current.baseSnow = level;
    signal.current.draw();
  }, []);

  useBeforePaint(() => {
    if (tunedPath.current === pathname) return;
    tunedPath.current = pathname;
    const screen = pictureRef.current;
    const live = signal.current;
    if (screen) {
      screen.scrollTop = 0;
      const focused = document.activeElement;
      if (!focused || focused === document.body || screen.contains(focused)) {
        screen.focus({ preventScroll: true });
      }
    }
    setOsdKey((key) => key + 1);
    play((s) => s.channel());
    if (prefersStill()) return;

    live.snow = 1;
    live.draw();
    void ramp(460, (remaining) => {
      live.snow = Math.min(1, remaining * 1.7);
      live.draw();
    });
    screen?.animate(
      [
        { transform: "translateY(-14%) skewX(-3deg)", filter: "brightness(2.2)" },
        { transform: "translateY(5%) skewX(1.5deg)", filter: "brightness(1.6)", offset: 0.55 },
        { transform: "none", filter: "brightness(1)" },
      ],
      { duration: 420, easing: "steps(7)" },
    );
  }, [pathname, play]);

  useEffect(() => {
    if (!power || picture === "clean") return;
    const timer = setInterval(() => {
      if (!document.hidden) void warp(420, 7);
    }, GLITCH_EVERY_MS);
    return () => clearInterval(timer);
  }, [power, picture, warp]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest("input, textarea")) return;
      const wanted = CHANNELS.find(({ number }) => String(number) === event.key);
      if (!wanted) return;
      setPower(true);
      router.push(wanted.path);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  const togglePower = () => {
    play((s) => s.power(!power));
    setPower(!power);
  };

  const controls = useMemo(() => ({ degauss, setBaseSnow }), [degauss, setBaseSnow]);

  return (
    <SetContext.Provider value={controls}>
      <div className="set" data-power={power ? "on" : "off"}>
        <div className="bezel">
          <div className="tube" ref={tubeRef}>
            <div
              className="raster"
              inert={!power}
              onAnimationEnd={(event) => {
                if (event.animationName === "warm-up") delete document.documentElement.dataset.boot;
              }}
            >
              <main className="picture" ref={pictureRef} tabIndex={-1}>
                {children}
              </main>
              <TubeCanvas signal={signal} running={power} />
              <p className="osd" key={osdKey} aria-hidden="true">
                {channel ? `CH ${String(channel.number).padStart(2, "0")}` : "CH --"}
              </p>
            </div>
          </div>
        </div>

        <ControlPanel
          channel={channel}
          power={power}
          stained={stained}
          onPower={togglePower}
          onDegauss={degauss}
          onTune={() => setPower(true)}
          onClick={() => play((s) => s.click())}
        >
          <Magnet tube={tubeRef} signal={signal} onStain={() => setStained(true)} />
        </ControlPanel>

        <svg className="filters" aria-hidden="true">
          <filter id="warp" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="turbulence" baseFrequency="0.004 0.05" numOctaves="1" result="wave" />
            <feDisplacementMap
              ref={warpRef}
              in="SourceGraphic"
              in2="wave"
              scale="0"
              xChannelSelector="G"
              yChannelSelector="A"
            />
          </filter>
        </svg>
      </div>
    </SetContext.Provider>
  );
}
