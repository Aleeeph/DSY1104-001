import { describe, it, expect } from 'vitest';
import {
  agregarItem, cambiarCantidad, quitarItem, subtotal, calcularEnvio, calcularTotal, cantidadTotal,
} from '../utils/cart.js';
import { formatCLP } from '../utils/format.js';

const guitarra = { codigo: 'GA005', nombre: 'Guitarra 3/4 Niños', categoria: 'Guitarras Acústicas', marca: 'Yamaha', precio: 79990, stock: 6 };

describe('Lógica del carrito', () => {
  it('agrega productos y acumula cantidades sin superar el stock', () => {
    let items = agregarItem([], guitarra, 4);
    items = agregarItem(items, guitarra, 4);
    expect(items).toHaveLength(1);
    expect(items[0].cantidad).toBe(6);
  });

  it('no agrega productos agotados', () => {
    expect(agregarItem([], { ...guitarra, stock: 0 }, 1)).toEqual([]);
  });

  it('cambiar la cantidad a 0 quita el producto y respeta el stock máximo', () => {
    let items = agregarItem([], guitarra, 2);
    items = cambiarCantidad(items, 'GA005', 50);
    expect(items[0].cantidad).toBe(6);
    expect(cambiarCantidad(items, 'GA005', 0)).toEqual([]);
    expect(quitarItem(items, 'GA005')).toEqual([]);
  });

  it('calcula subtotal y cantidad total', () => {
    const items = agregarItem([], guitarra, 3);
    expect(subtotal(items)).toBe(239970);
    expect(cantidadTotal(items)).toBe(3);
  });

  it('calcula el envío: retiro gratis, despacho con costo y gratis desde $150.000', () => {
    expect(calcularEnvio(50000, 'retiro')).toBe(0);
    expect(calcularEnvio(50000, 'despacho')).toBe(5990);
    expect(calcularEnvio(150000, 'despacho')).toBe(0);
    expect(calcularTotal(50000, 'despacho')).toBe(55990);
  });

  it('formatea pesos chilenos con separador de miles', () => {
    expect(formatCLP(129990)).toBe('$129.990');
    expect(formatCLP(0)).toBe('$0');
  });
});
