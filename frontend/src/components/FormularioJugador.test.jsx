import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FormularioJugador from './FormularioJugador.jsx';
import { ErrorApi } from '../api/plantillaApi.js';

const EQUIPOS = [{ clave: 3, nombre: 'Argentina' }, { clave: 4, nombre: 'Francia' }];

function montar(props = {}) {
  const onGuardar = props.onGuardar ?? vi.fn().mockResolvedValue();
  const onCancelar = vi.fn();
  render(<FormularioJugador equipos={EQUIPOS} onGuardar={onGuardar} onCancelar={onCancelar} {...props} />);
  return { onGuardar, onCancelar, usuario: userEvent.setup() };
}

async function llenar(usuario, { nombre, equipo, posicion, dorsal }) {
  await usuario.type(screen.getByLabelText('Nombre'), nombre);
  await usuario.selectOptions(screen.getByLabelText('Selección'), equipo);
  await usuario.selectOptions(screen.getByLabelText('Posición'), posicion);
  await usuario.type(screen.getByLabelText('Dorsal'), dorsal);
}

describe('FormularioJugador', () => {
  it('muestra el error de cada campo y no envía si el formulario está vacío', async () => {
    const { onGuardar, usuario } = montar();
    await usuario.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('Selecciona una selección')).toBeInTheDocument();
    expect(screen.getByText(/La posición debe ser una de/)).toBeInTheDocument();
    expect(screen.getByText(/entre 1 y 26/)).toBeInTheDocument();
    expect(onGuardar).not.toHaveBeenCalled();
  });

  it('con datos válidos envía los datos normalizados', async () => {
    const { onGuardar, usuario } = montar();
    await llenar(usuario, { nombre: '  Lautaro   Martínez ', equipo: '3', posicion: 'Delantero', dorsal: '22' });
    await usuario.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(onGuardar).toHaveBeenCalledWith({ nombre: 'Lautaro Martínez', equipo: 3, posicion: 'Delantero', dorsal: 22, valoracion: 75 });
  });

  it('muestra los errores que devuelve la API (por ejemplo, dorsal repetido)', async () => {
    const onGuardar = vi.fn().mockRejectedValue(
      new ErrorApi('El dorsal 10 ya está asignado en esta selección', 409, { dorsal: 'El dorsal 10 ya está asignado en esta selección' }));
    const { usuario } = montar({ onGuardar });
    await llenar(usuario, { nombre: 'Jugador Repetido', equipo: '3', posicion: 'Delantero', dorsal: '10' });
    await usuario.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(await screen.findAllByText('El dorsal 10 ya está asignado en esta selección')).toHaveLength(2);
  });

  it('en modo edición aparece precargado con los datos del jugador', () => {
    montar({ jugador: { clave: 3, nombre: 'Lionel Messi', equipo_clave: 3, posicion: 'Delantero', dorsal: 10 } });
    expect(screen.getByRole('heading', { name: 'Editar jugador' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre')).toHaveValue('Lionel Messi');
    expect(screen.getByLabelText('Selección')).toHaveValue('3');
    expect(screen.getByLabelText('Dorsal')).toHaveValue(10);
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument();
  });

  it('Cancelar cierra el formulario sin guardar', async () => {
    const { onGuardar, onCancelar, usuario } = montar();
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancelar).toHaveBeenCalled();
    expect(onGuardar).not.toHaveBeenCalled();
  });
});
