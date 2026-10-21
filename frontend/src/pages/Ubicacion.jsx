// Ubicación referencial de la tienda en Viña del Mar (la dirección exacta debe confirmarla el negocio).
const TIENDA = {
  nombre: 'Sonido Vivo - Casa matriz',
  direccion: 'Av. Valparaíso 1234 (dirección referencial), Viña del Mar',
  lat: -33.0245,
  lng: -71.5518,
  horario: 'Lunes a sábado, 10:00 a 19:00 hrs (referencial)',
};

export default function Ubicacion() {
  const d = 0.006;
  const bbox = `${TIENDA.lng - d},${TIENDA.lat - d},${TIENDA.lng + d},${TIENDA.lat + d}`;
  const mapaSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${TIENDA.lat},${TIENDA.lng}`;
  const comoLlegar = `https://www.google.com/maps/dir/?api=1&destination=${TIENDA.lat},${TIENDA.lng}`;

  return (
    <>
      <h1 className="h3 mb-3">Nuestra tienda y puntos de retiro</h1>
      <div className="row g-4">
        <div className="col-12 col-lg-5">
          <div className="card sv-card">
            <div className="card-body">
              <h2 className="h5">{TIENDA.nombre}</h2>
              <p className="mb-1">📍 {TIENDA.direccion}</p>
              <p className="mb-1">🕒 {TIENDA.horario}</p>
              <p className="text-muted small">Punto de retiro disponible para pedidos con "Retiro en tienda". También reparamos instrumentos de cuerda.</p>
              <a className="btn btn-dark" href={comoLlegar} target="_blank" rel="noopener noreferrer">Cómo llegar</a>
            </div>
          </div>
        </div>
        <div className="col-12 col-lg-7">
          <div className="ratio ratio-4x3 sv-map">
            <iframe title="Mapa de la tienda Sonido Vivo en Viña del Mar" src={mapaSrc} loading="lazy" />
          </div>
          <p className="small text-muted mt-2">Mapa de OpenStreetMap (requiere conexión a internet). Se integrará con Leaflet en la siguiente etapa.</p>
        </div>
      </div>
    </>
  );
}
