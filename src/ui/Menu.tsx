import { M1_CRITTERS, TERRAINS } from "../core/critters";
import { TRACKS } from "../core/tracks";
import { Face, KindIcon, TerrainIcon } from "./icons";
import "./menu.css";

export interface MenuProps {
  trackId: string;
  critterId: string;
  gadget: boolean;
  onChange: (change: {
    trackId?: string;
    critterId?: string;
    gadget?: boolean;
  }) => void;
  onRace: () => void;
}

/** Stat bars are scaled against this (the best M1 stat is 18). */
const STAT_MAX = 20;

export function Menu({
  trackId,
  critterId,
  gadget,
  onChange,
  onRace,
}: MenuProps) {
  return (
    <div class="menu">
      <div class="menu-body">
        <div class="menu-title">Critter Dash</div>
        <div class="menu-section">
          {TRACKS.map((t) => (
            <button
              type="button"
              key={t.id}
              class={`track-card${t.id === trackId ? " on" : ""}`}
              aria-pressed={t.id === trackId}
              onClick={() => onChange({ trackId: t.id })}
            >
              <span class="track-name">{t.name}</span>
              <span class="track-kinds">
                {t.sections.map((s, i) => (
                  <span key={`${i}${s.kind}`} class={`kind kind-${s.kind}`}>
                    <KindIcon kind={s.kind} size={14} />
                  </span>
                ))}
              </span>
            </button>
          ))}
        </div>
        <div class="menu-section critters">
          {M1_CRITTERS.map((c) => (
            <button
              type="button"
              key={c.id}
              class={`critter-card${c.id === critterId ? " on" : ""}`}
              aria-pressed={c.id === critterId}
              onClick={() => onChange({ critterId: c.id })}
            >
              <span class="face">
                <Face speciesId={c.speciesId} colour={c.colour} />
              </span>
              <span class="critter-name">{c.name}</span>
              <span class="stats">
                {TERRAINS.map((t) => (
                  <span class="stat" key={t}>
                    <span class={`kind kind-${t === "fly" ? "glide" : t}`}>
                      <TerrainIcon terrain={t} size={12} />
                    </span>
                    <span class="stat-track">
                      <span
                        class="stat-fill"
                        style={{ width: `${(c.stats[t] / STAT_MAX) * 100}%` }}
                      />
                    </span>
                  </span>
                ))}
              </span>
            </button>
          ))}
        </div>
        <div class="menu-actions">
          <button
            type="button"
            class={`gadget-toggle${gadget ? " on" : ""}`}
            aria-pressed={gadget}
            onClick={() => onChange({ gadget: !gadget })}
          >
            <span class="bubble" />
            Gadget {gadget ? "on" : "off"}
          </button>
          <button type="button" class="race-btn" onClick={onRace}>
            Race
          </button>
        </div>
      </div>
    </div>
  );
}
