import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Sobres from './Sobres.jsx';

const carta = (clave, nombre, rareza, nueva) => ({
  clave, nombre, rareza, nueva, posicion: 'Delantero', equipo: 'Francia', pais: 'FRA', dorsal: clave, valoracion: 80, foto: null,
});
const estado = (total) => ({
  sobres: { diarios: total, extra: 0, total, por_dia: 3 }, proximo_reinicio: new Date(Date.now() + 60_000).toISOString(),
  album: { distintas: 0, total: 99, repetidas: 0 }, canje: { repetidas_por_sobre: 5, disponible: false }, cartas_por_sobre: 5,
});

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe('Sobres', () => {
  it('sin sobres el botón está desactivado y muestra la cuenta atrás', () => {
    render(<Sobres juego={{ estado: estado(0), setEstado: vi.fn(), recargar: vi.fn() }} onAviso={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'No tienes sobres disponibles' })).toBeDisabled();
    expect(screen.getByText(/Se recargan en/)).toBeInTheDocument();
  });

  it('abre un sobre, reparte las cartas boca abajo y las voltea una por una', async () => {
    const cartas = [carta(1, 'Jules Koundé', 'plata', true), carta(2, 'Kylian Mbappé', 'bronce', false)];
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true, status: 201, json: () => Promise.resolve({ ok: true, data: { tipo: 'diario', cartas, estado: estado(2) } }),
    });
    const juego = { estado: estado(3), setEstado: vi.fn(), recargar: vi.fn() };
    const u = userEvent.setup();
    render(<Sobres juego={juego} onAviso={vi.fn()} />);
    await u.click(screen.getByRole('button', { name: 'Abrir sobre' }));
    const primera = await screen.findByRole('button', { name: 'Voltear carta 1' }, { timeout: 3000 });
    expect(juego.setEstado).toHaveBeenCalledWith(expect.objectContaining({ sobres: expect.objectContaining({ total: 2 }) }));
    await u.click(primera);
    expect(screen.getByRole('button', { name: 'Jules Koundé, Plata' })).toHaveClass('volteada');
    expect(screen.getByText('¡NUEVA!')).toBeInTheDocument();
  });
});
