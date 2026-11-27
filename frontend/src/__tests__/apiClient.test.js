import { describe, it, expect, vi, beforeEach } from 'vitest';
import { api, ApiError, configurarSesionInvalida } from '../services/apiClient.js';
import { guardar } from '../utils/storage.js';

const respuesta = (estado, cuerpo) => ({ ok: estado < 400, status: estado, json: async () => cuerpo });

describe('Cliente HTTP (apiClient)', () => {
  beforeEach(() => {
    configurarSesionInvalida(null);
  });

  it('agrega el encabezado Authorization cuando hay token guardado', async () => {
    guardar('sv_token', 'token-de-prueba');
    const fetchFalso = vi.fn().mockResolvedValue(respuesta(200, []));
    vi.stubGlobal('fetch', fetchFalso);
    await api('/api/productos');
    const [url, init] = fetchFalso.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/productos');
    expect(init.method).toBe('GET');
    expect(init.headers.Authorization).toBe('Bearer token-de-prueba');
  });

  it('no envía el token en las rutas públicas', async () => {
    guardar('sv_token', 'token-de-prueba');
    const fetchFalso = vi.fn().mockResolvedValue(respuesta(200, {}));
    vi.stubGlobal('fetch', fetchFalso);
    await api('/api/auth/login', { metodo: 'POST', cuerpo: { email: 'a@b.cl' }, conAuth: false });
    const init = fetchFalso.mock.calls[0][1];
    expect(init.headers.Authorization).toBeUndefined();
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(init.body).toBe(JSON.stringify({ email: 'a@b.cl' }));
  });

  it('convierte las respuestas de error en ApiError con mensaje y errores por campo', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(400, { mensaje: 'Revisa los datos ingresados.', errores: { email: 'Correo inválido' } })));
    await expect(api('/api/auth/registro', { metodo: 'POST', cuerpo: {} })).rejects.toMatchObject({
      estado: 400,
      message: 'Revisa los datos ingresados.',
      errores: { email: 'Correo inválido' },
    });
  });

  it('un 401 con token llama al manejador de sesión inválida', async () => {
    guardar('sv_token', 'token-vencido');
    const manejador = vi.fn();
    configurarSesionInvalida(manejador);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(401, { mensaje: 'La sesión expiró.' })));
    await expect(api('/api/productos')).rejects.toBeInstanceOf(ApiError);
    expect(manejador).toHaveBeenCalledWith('La sesión expiró.');
  });

  it('un 401 sin token (login fallido) no cierra ninguna sesión', async () => {
    const manejador = vi.fn();
    configurarSesionInvalida(manejador);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(401, { mensaje: 'Correo o contraseña incorrectos.' })));
    await expect(api('/api/auth/login', { metodo: 'POST', cuerpo: {}, conAuth: false })).rejects.toThrow('Correo o contraseña incorrectos.');
    expect(manejador).not.toHaveBeenCalled();
  });

  it('un 403 conserva el mensaje del backend y no cierra la sesión', async () => {
    guardar('sv_token', 'token-valido');
    const manejador = vi.fn();
    configurarSesionInvalida(manejador);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(403, { mensaje: 'No tienes permisos para realizar esta acción.' })));
    await expect(api('/api/usuarios')).rejects.toMatchObject({ estado: 403 });
    expect(manejador).not.toHaveBeenCalled();
  });

  it('informa cuando no hay conexión con el servidor', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(api('/api/productos')).rejects.toMatchObject({ estado: 0 });
  });

  it('devuelve null en las respuestas 204', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 204, json: async () => { throw new Error('sin cuerpo'); } }));
    await expect(api('/api/productos/GA001', { metodo: 'DELETE' })).resolves.toBeNull();
  });
});
