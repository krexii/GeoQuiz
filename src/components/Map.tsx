import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Circle, Polygon, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Geometry, PointGeometry, PolygonGeometry } from '../types';

// Fix Leaflet default icon issue for Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface MapProps {
  guessedPosition?: { lat: number; lng: number } | null;
  correctGeometry?: Geometry | null;
  onMapClick?: (lat: number, lng: number) => void;
  showCorrectAnswer?: boolean;
  isAdmin?: boolean;
  onPolygonPointClick?: (lat: number, lng: number) => void;
  polygonPoints?: [number, number][];
}

/**
 * Komponentas, kuris atnaujina žemėlapio vaizdą
 */
function MapUpdater({ center, zoom, onReady }: { center: [number, number]; zoom: number; onReady?: (map: L.Map) => void }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
    if (onReady) {
      onReady(map);
    }
  }, [map, center, zoom, onReady]);
  return null;
}

/**
 * Komponentas, kuris klausosi click eventų
 */
function MapClickHandler({
  onMapClick,
  isAdmin,
  onPolygonPointClick,
}: {
  onMapClick?: (lat: number, lng: number) => void;
  isAdmin: boolean;
  onPolygonPointClick?: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click: (e) => {
      if (onMapClick && !isAdmin) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      } else if (isAdmin && onPolygonPointClick) {
        onPolygonPointClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

export default function Map({
  guessedPosition,
  correctGeometry,
  onMapClick,
  showCorrectAnswer = false,
  isAdmin = false,
  onPolygonPointClick,
  polygonPoints = [],
}: MapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Pradinis vaizdas: Afrika
  const initialCenter: [number, number] = [2, 20];
  const initialZoom = 3;

  // Užtikrinti, kad žemėlapis būtų inicializuotas po to, kai komponentas mount'inamas
  useEffect(() => {
    const timer = setTimeout(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const handleMapReady = (map: L.Map) => {
    mapRef.current = map;
    // Užtikrinti, kad žemėlapis būtų teisingo dydžio po inicializacijos
    setTimeout(() => {
      map.invalidateSize();
    }, 0);
  };

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative', zIndex: 0 }}>
      <MapContainer
        center={initialCenter}
        zoom={initialZoom}
        style={{ height: '100%', width: '100%', zIndex: 0 }}
        ref={mapRef}
        scrollWheelZoom={true}
      >
        {/* Topografinis žemėlapis be teksto - Esri World Physical Map (full opacity, be teksto) */}
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}"
          attribution='Tiles &copy; Esri &mdash; Source: US National Park Service'
          maxZoom={19}
          opacity={1}
          errorTileUrl="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='256' height='256'%3E%3Crect fill='%23ddd' width='256' height='256'/%3E%3Ctext fill='%23999' font-family='sans-serif' font-size='14' x='50%25' y='50%25' text-anchor='middle' dy='.3em'%3ENepavyko įkelti žemėlapio%3C/text%3E%3C/svg%3E"
        />
        
        {/* Boundaries layer - aiškios sienos be teksto (mažas opacity, kad būtų aiškios sienos, bet nepermatomas) */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          maxZoom={19}
          subdomains="abcd"
          opacity={0.2}
          zIndex={1}
        />
        <MapUpdater center={initialCenter} zoom={initialZoom} onReady={handleMapReady} />
        <MapClickHandler
          onMapClick={onMapClick}
          isAdmin={isAdmin}
          onPolygonPointClick={onPolygonPointClick}
        />

        {/* Spėjimo žymeklis */}
        {guessedPosition && (
          <Marker
            position={[guessedPosition.lat, guessedPosition.lng]}
            icon={L.icon({
              iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiIGZpbGw9IiM0Mjg1RjQiLz4KPC9zdmc+',
              iconSize: [24, 24],
              iconAnchor: [12, 12],
            })}
          />
        )}

        {/* Teisingas atsakymas - Point */}
        {showCorrectAnswer && correctGeometry?.kind === 'point' && (
          <>
            <Marker
              position={[(correctGeometry as PointGeometry).lat, (correctGeometry as PointGeometry).lng]}
              icon={L.icon({
                iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiIGZpbGw9IiMxMEI5ODEiLz4KPC9zdmc+',
                iconSize: [24, 24],
                iconAnchor: [12, 12],
              })}
            />
            <Circle
              center={[(correctGeometry as PointGeometry).lat, (correctGeometry as PointGeometry).lng]}
              radius={(correctGeometry as PointGeometry).radiusKm * 1000}
              pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.2 }}
            />
          </>
        )}

        {/* Teisingas atsakymas - Polygon */}
        {showCorrectAnswer && correctGeometry?.kind === 'polygon' && (
          <Polygon
            positions={(correctGeometry as PolygonGeometry).coordinates.map(([lat, lng]) => [lat, lng])}
            pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.2 }}
          />
        )}

        {/* Admin režimas - polygon taškai */}
        {isAdmin &&
          polygonPoints.map(([lat, lng], index) => (
            <Marker
              key={index}
              position={[lat, lng]}
              icon={L.icon({
                iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiIGZpbGw9IiNFRjQ0NDQiLz4KPC9zdmc+',
                iconSize: [20, 20],
                iconAnchor: [10, 10],
              })}
            />
          ))}
      </MapContainer>

      {/* Reset view mygtukas */}
      <button
        onClick={() => {
          if (mapRef.current) {
            mapRef.current.setView(initialCenter, initialZoom);
          }
        }}
        style={{
          position: 'absolute',
          top: '10px',
          right: '10px',
          zIndex: 1000,
          padding: '8px 16px',
          backgroundColor: 'white',
          border: '1px solid #ccc',
          borderRadius: '4px',
          cursor: 'pointer',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        }}
        aria-label="Atstatyti vaizdą"
      >
        🔄 Atstatyti
      </button>
    </div>
  );
}
