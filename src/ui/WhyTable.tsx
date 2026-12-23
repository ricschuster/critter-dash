/** Seconds won and lost against one rival, by terrain, by the gadget and by cheering. */
import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import type { Terrain } from "../core/types";
import type { Why } from "../core/why";
import { barFraction, barScale, secondsLabel } from "../view/resultsState";
import { Heart, TerrainIcon } from "./icons";
import "./why.css";

export function WhyTable({
  why,
  rival,
  gadget = <span class="bubble" />,
  train = why.rows.find((r) => r.trainThis)?.terrain,
}: {
  why: Why;
  /** The face of the racer compared with. */
  rival: ComponentChildren;
  /** A picture for the gadget row. */
  gadget?: ComponentChildren;
  /** The skill to mark; when left out the one that lost the most time. */
  train?: Terrain | undefined;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (key: string) => setOpen(open === key ? null : key);
  const scale = barScale(why);
  return (
    <>
      <div class="why-head">
        <span>Why?</span>
        {rival && (
          <span class="vs">
            vs
            <span class="mini-face">{rival}</span>
          </span>
        )}
      </div>
      <div class="why">
        {why.rows.map((row) => {
          const gained = row.delta < 0;
          const frac = barFraction(row.delta, scale) * 100;
          const key = row.terrain;
          return (
            <button
              type="button"
              key={key}
              class="why-row"
              aria-expanded={open === key}
              data-terrain={row.terrain}
              onClick={() => toggle(key)}
            >
              <span
                class={`kind kind-${row.terrain === "fly" ? "glide" : row.terrain}`}
              >
                <TerrainIcon terrain={row.terrain} size={22} />
              </span>
              <span class="bar-area">
                <span class="bar-mid" />
                <span
                  class={`bar ${gained ? "gain" : "loss"}`}
                  style={{ width: `${frac / 2}%` }}
                />
              </span>
              <span class="why-end">
                {open === key ? (
                  <span class="secs">{secondsLabel(row.delta)}</span>
                ) : (
                  row.terrain === train && (
                    <span class="train">{"\u25B2"} train</span>
                  )
                )}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          class="why-row gadget-row"
          aria-expanded={open === "gadget"}
          data-terrain="gadget"
          onClick={() => toggle("gadget")}
        >
          <span class="kind kind-gadget">{gadget}</span>
          <span class="bar-area">
            <span class="bar-mid" />
            {why.gadget && (
              <span
                class="bar gain"
                style={{
                  width: `${barFraction(why.gadget.saved, scale) * 50}%`,
                }}
              />
            )}
          </span>
          <span class="why-end">
            {why.gadget === null ? (
              <span class="off">off</span>
            ) : (
              open === "gadget" && (
                <span class="secs">{secondsLabel(-why.gadget.saved)}</span>
              )
            )}
          </span>
        </button>
        {why.cheer && (
          <button
            type="button"
            class="why-row gadget-row"
            aria-expanded={open === "cheer"}
            data-terrain="cheer"
            onClick={() => toggle("cheer")}
          >
            <span class="kind kind-cheer">
              <Heart size={24} />
            </span>
            <span class="bar-area">
              <span class="bar-mid" />
              <span
                class="bar gain"
                style={{
                  width: `${barFraction(why.cheer.saved, scale) * 50}%`,
                }}
              />
            </span>
            <span class="why-end">
              {open === "cheer" && (
                <span class="secs">{secondsLabel(-why.cheer.saved)}</span>
              )}
            </span>
          </button>
        )}
      </div>
    </>
  );
}
