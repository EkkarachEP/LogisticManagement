import type { ReactNode } from 'react';

// Stand-in for @vis.gl/react-google-maps: renders markers as list items and exposes a map click button.
export function APIProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function Map({ children, onClick }: { children?: ReactNode; onClick?: (e: { detail: { latLng: { lat: number; lng: number } } }) => void }) {
  return (
    <div data-testid="mock-map">
      <button type="button" onClick={() => onClick?.({ detail: { latLng: { lat: 13.81, lng: 100.56 } } })}>
        mock-map-click
      </button>
      <ul>{children}</ul>
    </div>
  );
}

export function AdvancedMarker({ title, children }: { title?: string; children?: ReactNode }) {
  return <li data-testid="marker" data-title={title}>{children}</li>;
}

export function Pin({ glyphText }: { glyphText?: string }) {
  return <span data-testid="pin">{glyphText}</span>;
}

export const useMap = () => null;
export const useMapsLibrary = () => null;
