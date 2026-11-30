import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfirmarBaja from './ConfirmarBaja.jsx';

const GAVI = { clave: 25, nombre: 'Gavi', equipo: 'España', dorsal: 9 };

describe('ConfirmarBaja', () => {
  it('pregunta por el jugador y deja el foco en Cancelar', () => {
    render(<ConfirmarBaja jugador={GAVI} onConfirmar={vi.fn()} onCancelar={vi.fn()} />);
    expect(screen.getByRole('alertdialog', { name: '¿Dar de baja a Gavi?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });

  it('Cancelar no confirma la baja', async () => {
    const onConfirmar = vi.fn();
    const onCancelar = vi.fn();
    render(<ConfirmarBaja jugador={GAVI} onConfirmar={onConfirmar} onCancelar={onCancelar} />);
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancelar).toHaveBeenCalled();
    expect(onConfirmar).not.toHaveBeenCalled();
  });

  it('Dar de baja confirma la acción', async () => {
    const onConfirmar = vi.fn().mockResolvedValue();
    render(<ConfirmarBaja jugador={GAVI} onConfirmar={onConfirmar} onCancelar={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Dar de baja' }));
    expect(onConfirmar).toHaveBeenCalledTimes(1);
  });

  it('si la API falla muestra el error y permite reintentar', async () => {
    const onConfirmar = vi.fn().mockRejectedValue(new Error('No existe un jugador con la clave 25'));
    render(<ConfirmarBaja jugador={GAVI} onConfirmar={onConfirmar} onCancelar={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Dar de baja' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No existe un jugador con la clave 25');
    expect(screen.getByRole('button', { name: 'Dar de baja' })).toBeEnabled();
  });
});
