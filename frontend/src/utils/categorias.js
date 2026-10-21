const ICONOS = {
  'Guitarras Acústicas': '🎸',
  'Guitarras Eléctricas': '⚡',
  'Bajos Eléctricos': '🎶',
  'Baterías': '🥁',
  'Teclados y Pianos': '🎹',
  'Amplificadores': '🔊',
  'Micrófonos': '🎤',
  'Pedales de Efectos': '🎛️',
  'Accesorios': '🎼',
  'Estudio y Grabación': '🎧',
};

export function iconoCategoria(categoria) {
  return ICONOS[categoria] || '🎵';
}
