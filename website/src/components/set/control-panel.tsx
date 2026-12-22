"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CHANNELS, stepChannel, type Channel } from "@/lib/channels";
import { next, PHOSPHORS, PICTURES, updateSettings, useSettings, VOLUMES } from "@/lib/settings";

type Props = {
  channel: Channel | null;
  power: boolean;
  stained: boolean;
  onPower: () => void;
  onDegauss: () => void;
  onTune: () => void;
  onClick: () => void;
  children: ReactNode;
};

type KnobProps<T extends string> = {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
};

function Knob<T extends string>({ label, options, value, onChange }: KnobProps<T>) {
  const turn = -50 + (100 / (options.length - 1)) * options.indexOf(value);
  return (
    <button type="button" className="knob" onClick={() => onChange(next(options, value))}>
      <span className="knob-cap" style={{ transform: `rotate(${turn}deg)` }} aria-hidden="true" />
      <span className="knob-label">{label}</span>
      <span className="knob-value">{value}</span>
    </button>
  );
}

export default function ControlPanel({
  channel,
  power,
  stained,
  onPower,
  onDegauss,
  onTune,
  onClick,
  children,
}: Props) {
  const settings = useSettings();
  const down = stepChannel(channel, -1);
  const up = stepChannel(channel, 1);

  return (
    <aside className="panel" aria-label="Television controls">
      <p className="badge">Kodenobi</p>

      <nav className="tuner" aria-label="Channels">
        {CHANNELS.map((option) => (
          <Link
            key={option.path}
            href={option.path}
            className="tuner-key"
            aria-current={option === channel ? "page" : undefined}
            onClick={onTune}
          >
            <span className="tuner-number">{option.number}</span>
            {option.name}
          </Link>
        ))}
      </nav>

      <nav className="rocker" aria-label="Change channel">
        <Link href={down.path} className="rocker-key" aria-label={`Channel down: ${down.name}`} onClick={onTune}>
          &minus;
        </Link>
        <Link href="/" className="rocker-now" onClick={onTune}>
          <span>{channel ? `${channel.number} ${channel.name}` : "No signal"}</span>
          <small>{channel?.path === "/" ? "You're at the guide" : "Back to the guide"}</small>
        </Link>
        <Link href={up.path} className="rocker-key" aria-label={`Channel up: ${up.name}`} onClick={onTune}>
          +
        </Link>
      </nav>

      <div className="grille">
        {children}
        <p className="warning">Keep magnets away from screen</p>
      </div>

      <div className="knobs">
        <Knob
          label="Color"
          options={PHOSPHORS}
          value={settings.phosphor}
          onChange={(phosphor) => {
            onClick();
            updateSettings({ phosphor });
          }}
        />
        <Knob
          label="Sound"
          options={VOLUMES}
          value={settings.volume}
          onChange={(volume) => updateSettings({ volume })}
        />
        <Knob
          label="Picture"
          options={PICTURES}
          value={settings.picture}
          onChange={(picture) => {
            onClick();
            updateSettings({ picture });
          }}
        />
      </div>

      <div className="switches">
        <button type="button" className="switch" onClick={onDegauss} disabled={!power}>
          <span className="lamp" data-lit={stained && power ? "" : undefined} aria-hidden="true" />
          Degauss
        </button>
        <button type="button" className="switch" onClick={onPower} aria-pressed={power}>
          <span className="lamp lamp-power" data-lit={power ? "" : undefined} aria-hidden="true" />
          Power
        </button>
      </div>
    </aside>
  );
}
