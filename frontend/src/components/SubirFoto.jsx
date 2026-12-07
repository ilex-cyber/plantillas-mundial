import { useState } from 'react';
import Modal from './Modal.jsx';
import AvatarJugador from './AvatarJugador.jsx';
import { subirFoto, quitarFoto } from '../api/plantillaApi.js';

const ANCHO = 300;
const ALTO = 360;

// Recorta la imagen al centro y la reduce a 300×360 en JPEG: la foto pesa ~30 KB en lugar de varios MB
function prepararImagen(archivo) {
  return new Promise((resolver, rechazar) => {
    if (!/^image\/(jpeg|png|webp)$/.test(archivo.type)) {
      rechazar(new Error('Elige una imagen JPG, PNG o WebP'));
      return;
    }
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      const escala = Math.max(ANCHO / img.width, ALTO / img.height);
      const w = ANCHO / escala;
      const h = ALTO / escala;
      const canvas = document.createElement('canvas');
      canvas.width = ANCHO;
      canvas.height = ALTO;
      canvas.getContext('2d').drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, 0, 0, ANCHO, ALTO);
      URL.revokeObjectURL(url);
      resolver(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rechazar(new Error('No se pudo leer la imagen')); };
    img.src = url;
  });
}

// Ventana para subir, cambiar o quitar la foto de un jugador
export default function SubirFoto({ jugador, onListo, onCancelar }) {
  const [vista, setVista] = useState(null);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);

  async function elegir(archivo) {
    if (!archivo) return;
    setError('');
    try {
      setVista(await prepararImagen(archivo));
    } catch (err) {
      setError(err.message);
    }
  }

  async function guardar() {
    setEnviando(true);
    try {
      const r = await subirFoto(jugador.clave, vista);
      onListo({ ...jugador, foto: r.data.foto }, `Foto actualizada: ${jugador.nombre}`);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  }

  async function quitar() {
    setEnviando(true);
    try {
      await quitarFoto(jugador.clave);
      onListo({ ...jugador, foto: null }, `${jugador.nombre} vuelve a su avatar ilustrado`);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={`Foto de ${jugador.nombre}`} onCerrar={onCancelar}>
      <div className="subir-foto">
        <div className="vista-foto">
          {vista ? <img src={vista} alt="Vista previa de la nueva foto" /> : <AvatarJugador jugador={jugador} />}
        </div>
        <label
          className={`zona-soltar ${arrastrando ? 'activa' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
          onDragLeave={() => setArrastrando(false)}
          onDrop={(e) => { e.preventDefault(); setArrastrando(false); elegir(e.dataTransfer.files[0]); }}
        >
          <span className="zona-icono">📷</span>
          <span>Arrastra una imagen aquí o <u>elige un archivo</u></span>
          <small>JPG, PNG o WebP. Se recorta y se reduce automáticamente.</small>
          <input type="file" accept="image/jpeg,image/png,image/webp" className="oculto"
                 onChange={(e) => elegir(e.target.files[0])} />
        </label>
      </div>
      {error && <p className="error-general" role="alert">{error}</p>}
      <div className="acciones">
        {jugador.foto && !vista && (
          <button type="button" className="boton peligro" onClick={quitar} disabled={enviando}>Quitar foto</button>
        )}
        <button type="button" className="boton secundario" onClick={onCancelar}>Cancelar</button>
        <button type="button" className="boton" onClick={guardar} disabled={!vista || enviando}>
          {enviando ? 'Guardando…' : 'Guardar foto'}
        </button>
      </div>
    </Modal>
  );
}
