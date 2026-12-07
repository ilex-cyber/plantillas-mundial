import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';

const MESSI = { clave: 1, nombre: 'Lionel Messi', equipo: 'Argentina', pais: 'ARG', posicion: 'Delantero', dorsal: 10, valoracion: 93, rareza: 'leyenda', foto: null };
const ESTADO = {
  sobres: { diarios: 3, extra: 2, total: 5, por_dia: 3 }, proximo_reinicio: new Date(Date.now() + 3_600_000).toISOString(),
  sobres_abiertos: 0, album: { distintas: 1, total: 1, repetidas: 0 }, canje: { repetidas_por_sobre: 5, disponible: false }, cartas_por_sobre: 5,
};

// La API simulada responde segun la ruta
function respuesta(ruta) {
  if (ruta.startsWith('/api/equipos')) return [];
  if (ruta.startsWith('/api/juego/estado')) return ESTADO;
  if (ruta.startsWith('/api/juego/album')) return [{ ...MESSI, cantidad: 1, obtenida: null }];
  if (ruta.startsWith('/api/juego/')) return [];
  return [MESSI];
}

beforeEach(() => {
  vi.spyOn(globalThis, 'fetch').mockImplementation((ruta) =>
    Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, data: respuesta(String(ruta)) }) }));
});
afterEach(() => vi.restoreAllMocks());

const usuario = (rol, permisos) => ({ usuario: rol, nombre: `Cuenta ${rol}`, rol, permisos });

async function irA(pestana) {
  await userEvent.setup().click(screen.getByRole('tab', { name: new RegExp(pestana) }));
}

describe('App muestra solo las acciones que permite el rol', () => {
  it('administrador: alta, edición, foto, baja y pestaña de usuarios', async () => {
    render(<App usuario={usuario('administrador',
      ['jugadores:ver', 'jugadores:crear', 'jugadores:editar', 'jugadores:eliminar', 'usuarios:ver', 'juego:jugar'])} onSalir={vi.fn()} />);
    await irA('Selecciones');
    await screen.findByText('Lionel Messi');
    expect(screen.getByRole('button', { name: '+ Nuevo jugador' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Editar a Lionel Messi' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cambiar la foto de Lionel Messi' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dar de baja a Lionel Messi' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Usuarios y permisos/ })).toBeInTheDocument();
  });

  it('capturista: alta y edición, sin baja ni usuarios', async () => {
    render(<App usuario={usuario('capturista', ['jugadores:ver', 'jugadores:crear', 'jugadores:editar', 'juego:jugar'])} onSalir={vi.fn()} />);
    await irA('Selecciones');
    await screen.findByText('Lionel Messi');
    expect(screen.getByRole('button', { name: '+ Nuevo jugador' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Editar a Lionel Messi' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dar de baja a Lionel Messi' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Usuarios y permisos/ })).not.toBeInTheDocument();
  });

  it('consultor: solo lectura, con aviso de modo consulta', async () => {
    render(<App usuario={usuario('consultor', ['jugadores:ver', 'juego:jugar'])} onSalir={vi.fn()} />);
    await irA('Selecciones');
    await screen.findByText('Lionel Messi');
    expect(screen.queryByRole('button', { name: '+ Nuevo jugador' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Editar a/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Cambiar la foto/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Dar de baja a/ })).not.toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('Modo consulta');
  });

  it('sin juego:jugar no aparecen el álbum, los sobres ni las plantillas propias', () => {
    render(<App usuario={usuario('lector', ['jugadores:ver'])} onSalir={vi.fn()} />);
    expect(screen.queryByRole('tab', { name: /Mi álbum/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Sobres/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Mis plantillas/ })).not.toBeInTheDocument();
  });
});

describe('Juego', () => {
  const jugador = usuario('consultor', ['jugadores:ver', 'juego:jugar']);

  it('la pestaña Sobres muestra cuántos sobres hay disponibles', async () => {
    render(<App usuario={jugador} onSalir={vi.fn()} />);
    expect(await screen.findByLabelText('5 disponibles')).toBeInTheDocument();
    await irA('Sobres');
    expect(await screen.findByRole('button', { name: 'Abrir sobre' })).toBeEnabled();
  });

  it('el álbum muestra las estampas que tiene el usuario con su avance', async () => {
    render(<App usuario={jugador} onSalir={vi.fn()} />);
    await screen.findByLabelText('5 disponibles');
    await irA('Mi álbum');
    expect(await screen.findByRole('button', { name: 'Lionel Messi, Leyenda 93' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Álbum completado al 100%/ })).toBeInTheDocument();
  });
});
