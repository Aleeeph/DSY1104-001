/** Muestra el estado de carga o el error de una consulta a la API. No dibuja nada si no hay ninguno. */
export default function EstadoCarga({ cargando, error, onReintentar }) {
  if (cargando) {
    return (
      <div className="text-muted py-4" role="status">
        Cargando información...
      </div>
    );
  }
  if (error) {
    return (
      <div className="alert alert-danger" role="alert">
        {error}{' '}
        {onReintentar && (
          <button type="button" className="btn btn-link p-0 align-baseline" onClick={onReintentar}>
            Reintentar
          </button>
        )}
      </div>
    );
  }
  return null;
}
