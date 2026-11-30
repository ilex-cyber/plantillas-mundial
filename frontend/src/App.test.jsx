import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App.jsx';

const JUGADORES = [{ clave: 1, nombre: 'Lionel Messi', equipo: 'Argentina', posicion: 'Delantero', dorsal: 10 }];

// La API simulada responde equipos y jugadores
beforeEach(() => {
  vi.spyOn(globalThis, 'fetch').mockImplementation((ruta) =>
    Promise.resolve({
      ok: true, status: 200,
      json: () => Promise.resolve({ ok: true, data: String(ruta).startsWith('/api/equipos') ? [] : JUGADORES }),
    }));
});
afterEach(() => vi.restoreAllMocks());

const usuario = (rol, permisos) => ({ usuario: rol, nombre: `Cuenta ${rol}`, rol, permisos });

describe('App muestra solo las acciones que permite el rol', () => {
  it('administrador: alta, edición, baja y pestaña de usuarios', async () => {
    render(<App usuario={usuario('administrador',
      ['jugadores:ver', 'jugadores:crear', 'jugadores:editar', 'jugadores:eliminar', 'usuarios:ver'])} onSalir={vi.fn()} />);
    await screen.findByText('Lionel Messi');
    expect(screen.getByRole('button', { name: '+ Nuevo jugador' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Editar a Lionel Messi' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dar de baja a Lionel Messi' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Usuarios y permisos' })).toBeInTheDocument();
  });

  it('capturista: alta y edición, sin baja ni usuarios', async () => {
    render(<App usuario={usuario('capturista', ['jugadores:ver', 'jugadores:crear', 'jugadores:editar'])} onSalir={vi.fn()} />);
    await screen.findByText('Lionel Messi');
    expect(screen.getByRole('button', { name: '+ Nuevo jugador' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Editar a Lionel Messi' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dar de baja a Lionel Messi' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Usuarios y permisos' })).not.toBeInTheDocument();
  });

  it('consultor: solo lectura, con aviso de modo consulta', async () => {
    render(<App usuario={usuario('consultor', ['jugadores:ver'])} onSalir={vi.fn()} />);
    await screen.findByText('Lionel Messi');
    expect(screen.queryByRole('button', { name: '+ Nuevo jugador' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Editar a/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Dar de baja a/ })).not.toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('Modo consulta');
  });
});
