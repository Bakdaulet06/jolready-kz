import "leaflet/dist/leaflet.css";
import { AttributionControl, CircleMarker, MapContainer, TileLayer, Tooltip } from "react-leaflet";
import type { Hotspot } from "../../types.ts";
import { HOTSPOT } from "../scene/palette.ts";
import { markerRadius, type RankBy } from "../../logic/hotspots.ts";

const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const CENTER: [number, number] = [43.245, 76.925];

type Props = {
  /** Ranked, most dangerous first. */
  hotspots: Hotspot[];
  by: RankBy;
  selectedId?: string;
  label: string;
  nameOf: (h: Hotspot) => string;
  onOpen: (id: string) => void;
};

/**
 * City map of hotspots (design tpl-almaty-map): OpenStreetMap tiles (attribution always shown), one circle per
 * place sized by the chosen number, the number on it. Circles, not Leaflet's image markers (they break under Vite).
 */
export default function HotspotMap({ hotspots, by, selectedId, label, nameOf, onOpen }: Props) {
  const largest = Math.max(0, ...hotspots.map((h) => h.stats[by]));
  return (
    <div role="region" aria-label={label} className="h-[300px] md:h-[460px] rounded border border-light-outline-variant overflow-hidden isolate">
      <MapContainer center={CENTER} zoom={13} minZoom={11} maxZoom={17} className="h-full w-full" scrollWheelZoom={false} attributionControl={false}>
        <AttributionControl prefix='<a href="https://leafletjs.com">Leaflet</a>' />
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution={OSM_ATTRIBUTION} />
        {/* Smallest last, so big circles never cover small ones. */}
        {[...hotspots].reverse().map((h) => {
          const top = h.id === hotspots[0]?.id;
          const picked = h.id === selectedId;
          const r = markerRadius(h.stats[by], largest);
          return (
            <CircleMarker
              key={`${h.id}-${by}`}
              center={[h.lat, h.lng]}
              radius={r}
              bubblingMouseEvents={false}
              pathOptions={{
                color: picked ? (top ? HOTSPOT.top : HOTSPOT.other) : HOTSPOT.ring,
                weight: picked ? 4 : 2,
                fillColor: top ? HOTSPOT.top : HOTSPOT.other,
                fillOpacity: 0.9,
              }}
              eventHandlers={{ click: () => onOpen(h.id) }}
            >
              <Tooltip permanent direction="center" className="hotspot-count" interactive={false}>
                <span aria-label={`${nameOf(h)}: ${h.stats[by]}`}>{h.stats[by]}</span>
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
