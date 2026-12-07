import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PanelAdministracion from './PanelAdministracion.jsx';

const USUARIOS = [
  { clave: 1, usuario: 'angel', nombre: 'Ángel Cruz', rol: 'administrador', activo: true, ultimo_acceso: null },
  { clave: 2, usuario: 'invitado', nombre: 'Invitado', rol: 'consultor', activo: true, ultimo_acceso: null },
];
const ROLES = {
  roles: [
    { clave: 1, nombre: 'administrador', descripcion: 'Todo', sistema: true, usuarios: 1, permisos: ['jugadores:ver', 'juego:jugar'] },
    { clave: 3, nombre: 'consultor', descripcion: 'Consulta', sistema: false, usuarios: 1, permisos: ['jugadores:ver'] },
  ],
  permisos: [
    { clave: 1, codigo: 'jugadores:ver', descripcion: 'Ver', sistema: true },
    { clave: 10, codigo: 'juego:jugar', descripcion: 'Jugar', sistema: true },
  ],
};

let peticiones;
beforeEach(() => {
  peticiones = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation((ruta, opciones = {}) => {
    peticiones.push({ ruta, metodo: opciones.method ?? 'GET', cuerpo: opciones.body ? JSON.parse(opciones.body) : null });
    const data = ruta === '/api/usuarios' ? USUARIOS : ruta === '/api/roles' ? ROLES : {};
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, mensaje: 'Listo', data }) });
  });
});
afterEach(() => vi.restoreAllMocks());

const yo = { usuario: 'angel', nombre: 'Ángel Cruz', rol: 'administrador' };
const permisos = (...lista) => (p) => lista.includes(p);

describe('PanelAdministracion', () => {
  it('sin permisos de escritura solo se consulta: no hay botones de alta, edición ni baja', async () => {
    render(<PanelAdministracion usuario={yo} puede={permisos('usuarios:ver')} onAviso={vi.fn()} />);
    await screen.findByText('Invitado');
    expect(screen.queryByRole('button', { name: '+ Nueva cuenta' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Editar la cuenta/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Eliminar la cuenta/ })).not.toBeInTheDocument();
  });

  it('el administrador no ve el botón para eliminar su propia cuenta', async () => {
    render(<PanelAdministracion usuario={yo} puede={permisos('usuarios:ver', 'usuarios:eliminar')} onAviso={vi.fn()} />);
    await screen.findByText('Invitado');
    expect(screen.getByRole('button', { name: 'Eliminar la cuenta invitado' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eliminar la cuenta angel' })).not.toBeInTheDocument();
  });

  it('crea una cuenta con los datos del formulario', async () => {
    const u = userEvent.setup();
    render(<PanelAdministracion usuario={yo} puede={permisos('usuarios:ver', 'usuarios:crear')} onAviso={vi.fn()} />);
    await u.click(await screen.findByRole('button', { name: '+ Nueva cuenta' }));
    const dialogo = screen.getByRole('dialog', { name: 'Nueva cuenta' });
    await u.type(within(dialogo).getByLabelText('Usuario'), 'maria.lopez');
    await u.type(within(dialogo).getByLabelText('Nombre completo'), 'María López');
    await u.type(within(dialogo).getByLabelText(/Contraseña/), 'Una-Clave-Segura');
    await u.click(within(dialogo).getByRole('button', { name: 'Crear cuenta' }));
    const alta = peticiones.find((p) => p.metodo === 'POST');
    expect(alta.ruta).toBe('/api/usuarios');
    expect(alta.cuerpo).toMatchObject({ usuario: 'maria.lopez', nombre: 'María López', rol: 'consultor', activo: true });
  });

  it('en la matriz, una casilla concede el permiso al rol; el rol de sistema no se puede tocar', async () => {
    const u = userEvent.setup();
    render(<PanelAdministracion usuario={yo} puede={permisos('usuarios:ver', 'roles:gestionar')} onAviso={vi.fn()} />);
    await u.click(await screen.findByRole('tab', { name: /Roles/ }));
    expect(screen.queryByRole('button', { name: 'administrador: juego:jugar' })).not.toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'consultor: juego:jugar' }));
    const cambio = peticiones.find((p) => p.metodo === 'PUT');
    expect(cambio.ruta).toBe('/api/roles/3');
    expect(cambio.cuerpo.permisos).toEqual(['jugadores:ver', 'juego:jugar']);
    expect(screen.getByRole('button', { name: 'consultor: juego:jugar' })).toHaveAttribute('aria-pressed', 'true');
  });
});
