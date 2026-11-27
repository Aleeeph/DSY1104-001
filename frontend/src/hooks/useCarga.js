import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Ejecuta una función asíncrona al montar y cada vez que cambian las dependencias.
 * Devuelve { datos, cargando, error, recargar }. Mientras recarga conserva los datos anteriores.
 */
export function useCarga(funcion, dependencias = []) {
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: '' });
  const [version, setVersion] = useState(0);
  const funcionRef = useRef(funcion);
  funcionRef.current = funcion;

  useEffect(() => {
    let activo = true;
    setEstado((e) => ({ ...e, cargando: true, error: '' }));
    Promise.resolve()
      .then(() => funcionRef.current())
      .then((datos) => {
        if (activo) setEstado({ datos, cargando: false, error: '' });
      })
      .catch((err) => {
        if (activo) setEstado({ datos: null, cargando: false, error: err?.message || 'Ocurrió un error inesperado.' });
      });
    return () => {
      activo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencias, version]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);
  return { ...estado, recargar };
}
