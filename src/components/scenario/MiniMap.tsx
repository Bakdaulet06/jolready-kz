import "leaflet/dist/leaflet.css";
import { SCENE } from "../scene/palette.ts";
import { AttributionControl, CircleMarker, MapContainer, TileLayer } from "react-leaflet";

// Licence text required by OpenStreetMap; it is the same in every language.
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

type Props = { lat: number; lng: number; label: string };

/**
 * Small, fixed OpenStreetMap view with a pin (design tpl-l227). Not draggable or zoomable in the demo.
 * The pin is a CircleMarker (ink dot, white ring) like the design, so Leaflet's default marker
 * image — which breaks under Vite — is never used.
 */
export default function MiniMap({ lat, lng, label }: Props) {
  return (
    <div role="img" aria-label={label} className="h-[150px] rounded border border-light-outline-variant overflow-hidden isolate">
      <MapContainer
        center={[lat, lng]}
        zoom={17}
        className="h-full w-full"
        dragging={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        touchZoom={false}
        boxZoom={false}
        keyboard={false}
        zoomControl={false}
        attributionControl={false}
      >
        {/* Plain prefix: Leaflet's default one includes a flag emoji, which the design rules out. */}
        <AttributionControl prefix='<a href="https://leafletjs.com">Leaflet</a>' />
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution={OSM_ATTRIBUTION} />
        <CircleMarker
          center={[lat, lng]}
          radius={7}
          pathOptions={{ color: SCENE.white, weight: 3, fillColor: SCENE.ink, fillOpacity: 1 }}
          interactive={false}
        />
      </MapContainer>
    </div>
  );
}
