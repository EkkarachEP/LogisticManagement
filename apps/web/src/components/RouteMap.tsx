import { useEffect } from 'react';
import { AdvancedMarker, Map, Pin, useMap, useMapsLibrary, type MapMouseEvent } from '@vis.gl/react-google-maps';

export interface MapPoint {
  key: string;
  latitude: number;
  longitude: number;
  label: string; // "W" for the warehouse, sequence number for stops
  kind: 'warehouse' | 'stop' | 'pending';
  title: string;
}

const MAP_ID = (import.meta.env.VITE_GOOGLE_MAP_ID as string | undefined) || 'DEMO_MAP_ID';
const BANGKOK = { lat: 13.7563, lng: 100.5018 };

const PIN_COLORS = {
  warehouse: { background: '#0b6e6e', borderColor: '#08504f', glyphColor: '#ffffff' },
  stop: { background: '#e8710a', borderColor: '#b35500', glyphColor: '#ffffff' },
  pending: { background: '#6b7a87', borderColor: '#4b5864', glyphColor: '#ffffff' },
} as const;

export function RouteMap({
  points,
  encodedPolyline,
  onMapClick,
  height = 420,
}: {
  points: MapPoint[];
  encodedPolyline?: string;
  onMapClick?: (lat: number, lng: number) => void;
  height?: number;
}) {
  const handleClick = (e: MapMouseEvent) => {
    const ll = e.detail.latLng;
    if (ll && onMapClick) onMapClick(ll.lat, ll.lng);
  };

  return (
    <div className="map" style={{ height }} data-testid="route-map">
      <Map mapId={MAP_ID} defaultCenter={BANGKOK} defaultZoom={10} gestureHandling="greedy" onClick={handleClick} clickableIcons={false}>
        {points.map((p) => (
          <AdvancedMarker key={p.key} position={{ lat: p.latitude, lng: p.longitude }} title={p.title}>
            <Pin {...PIN_COLORS[p.kind]} glyphText={p.label} />
          </AdvancedMarker>
        ))}
        {encodedPolyline ? <RoutePolyline encoded={encodedPolyline} /> : null}
        <FitBounds points={points} />
      </Map>
    </div>
  );
}

function RoutePolyline({ encoded }: { encoded: string }) {
  const map = useMap();
  const geometry = useMapsLibrary('geometry');

  useEffect(() => {
    if (!map || !geometry) return;
    const line = new google.maps.Polyline({
      path: geometry.encoding.decodePath(encoded),
      strokeColor: '#0b6e6e',
      strokeOpacity: 0.9,
      strokeWeight: 5,
      map,
    });
    return () => line.setMap(null);
  }, [map, geometry, encoded]);

  return null;
}

function FitBounds({ points }: { points: MapPoint[] }) {
  const map = useMap();
  const signature = points.map((p) => `${p.latitude},${p.longitude}`).join('|');

  useEffect(() => {
    if (!map || points.length === 0) return;
    if (points.length === 1) {
      map.setCenter({ lat: points[0]!.latitude, lng: points[0]!.longitude });
      map.setZoom(13);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    for (const p of points) bounds.extend({ lat: p.latitude, lng: p.longitude });
    map.fitBounds(bounds, 48);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, signature]);

  return null;
}
