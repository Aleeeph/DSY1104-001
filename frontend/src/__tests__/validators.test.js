import { describe, it, expect } from 'vitest';
import {
  validarEmail, validarTelefono, validarPassword, validarRegistro, validarCheckout, validarProducto, validarLogin,
} from '../utils/validators.js';

describe('Validaciones de formularios', () => {
  it('valida el formato del correo electrónico', () => {
    expect(validarEmail('cliente@sonidovivo.cl')).toBe(true);
    expect(validarEmail('cliente@sonidovivo')).toBe(false);
    expect(validarEmail('sin-arroba.cl')).toBe(false);
  });

  it('acepta celulares chilenos con y sin +56 y rechaza otros formatos', () => {
    expect(validarTelefono('+56 9 1234 5678')).toBe(true);
    expect(validarTelefono('912345678')).toBe(true);
    expect(validarTelefono('22345678')).toBe(false);
  });

  it('exige contraseñas de 8 caracteres con letras y números', () => {
    expect(validarPassword('Clave1234')).toBe(true);
    expect(validarPassword('corta1')).toBe(false);
    expect(validarPassword('sololetras')).toBe(false);
    expect(validarPassword('12345678')).toBe(false);
  });

  it('el login exige correo y contraseña con mensajes comprensibles', () => {
    const errores = validarLogin({ email: '', password: '' });
    expect(errores.email).toBe('Ingresa tu correo electrónico.');
    expect(errores.password).toBe('Ingresa tu contraseña.');
  });

  it('el registro detecta contraseñas que no coinciden', () => {
    const errores = validarRegistro({
      nombre: 'Ana Pérez', email: 'ana@mail.cl', telefono: '+56 9 8765 4321', password: 'Clave1234', confirmar: 'Otra1234',
    });
    expect(Object.keys(errores)).toEqual(['confirmar']);
  });

  it('el checkout con despacho exige dirección, comuna, región y courier', () => {
    const errores = validarCheckout({
      nombre: 'Ana Pérez', email: 'ana@mail.cl', telefono: '+56 9 8765 4321',
      tipoEntrega: 'despacho', metodoPago: 'transferencia', nroOperacion: 'ABC12345',
    });
    expect(errores).toHaveProperty('direccion');
    expect(errores).toHaveProperty('comuna');
    expect(errores).toHaveProperty('region');
    expect(errores).toHaveProperty('courier');
  });

  it('el checkout con retiro no pide dirección y no permite pago en tienda con despacho', () => {
    const base = { nombre: 'Ana Pérez', email: 'ana@mail.cl', telefono: '+56 9 8765 4321', nroOperacion: 'ABC12345' };
    expect(validarCheckout({ ...base, tipoEntrega: 'retiro', metodoPago: 'transferencia' })).toEqual({});
    const conDespacho = validarCheckout({
      ...base, tipoEntrega: 'despacho', direccion: 'Calle 123', comuna: 'Viña', region: 'Valparaíso', courier: 'Starken', metodoPago: 'pago_tienda',
    });
    expect(conDespacho.metodoPago).toMatch(/solo está disponible con retiro/);
  });

  it('el producto valida código, stock entero y precio positivo', () => {
    const errores = validarProducto({
      codigo: 'ga6', categoria: 'Accesorios', nombre: 'Correa', marca: 'Fender', modelo: 'X1', stock: '-2', precio: '0', descripcion: 'Correa de cuero',
    });
    expect(errores).toHaveProperty('codigo');
    expect(errores).toHaveProperty('stock');
    expect(errores).toHaveProperty('precio');
  });
});
