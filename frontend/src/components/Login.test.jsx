import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Login from './Login.jsx';

afterEach(() => vi.restoreAllMocks());

const respuesta = (estado, cuerpo) =>
  Promise.resolve({ ok: estado < 400, status: estado, json: () => Promise.resolve(cuerpo) });

describe('Login', () => {
  it('pide usuario y contraseña sin llamar a la API', async () => {
    const fetchSimulado = vi.spyOn(globalThis, 'fetch');
    render(<Login onEntrar={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(screen.getByText('Escribe tu usuario')).toBeInTheDocument();
    expect(screen.getByText('Escribe tu contraseña')).toBeInTheDocument();
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it('con credenciales correctas entrega el perfil con rol y permisos', async () => {
    const perfil = { usuario: 'roberto', nombre: 'Roberto Durán', rol: 'capturista', permisos: ['jugadores:ver'] };
    const fetchSimulado = vi.spyOn(globalThis, 'fetch').mockReturnValue(respuesta(200, { ok: true, data: perfil }));
    const onEntrar = vi.fn();
    render(<Login onEntrar={onEntrar} />);
    await userEvent.type(screen.getByLabelText('Usuario'), 'roberto');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'clave-de-prueba');
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(fetchSimulado).toHaveBeenCalledWith('/api/auth/login', expect.objectContaining({ method: 'POST' }));
    expect(onEntrar).toHaveBeenCalledWith(perfil);
  });

  it('si la API responde 401 muestra el error y borra la contraseña', async () => {
    vi.spyOn(globalThis, 'fetch').mockReturnValue(respuesta(401, { ok: false, error: 'Usuario o contraseña incorrectos' }));
    render(<Login onEntrar={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Usuario'), 'angel');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'equivocada');
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Usuario o contraseña incorrectos');
    expect(screen.getByLabelText('Contraseña')).toHaveValue('');
  });

  it('el botón Mostrar alterna la visibilidad de la contraseña', async () => {
    render(<Login onEntrar={vi.fn()} />);
    const campo = screen.getByLabelText('Contraseña');
    expect(campo).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(campo).toHaveAttribute('type', 'text');
  });
});
