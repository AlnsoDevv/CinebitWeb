import { useState } from 'react';
import './SignIn.css';

function Register({ onRegisterSuccess, onNavigateLogin }) {
  const [email, setEmail] = useState("");
  const [confirmarEmail, setConfirmarEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (email.trim().toLowerCase() !== confirmarEmail.trim().toLowerCase()) {
      setError("Los correos no coinciden");
      return;
    }

    if (password !== confirmarPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }

    setCargando(true);

    try {
      const res = await fetch('/api/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Error al registrar usuario');
      }

      const nombreUsuario = data.email.split("@")[0];
      onRegisterSuccess({
        id: data._id,
        nombre: nombreUsuario,
        email: data.email,
        rol: data.rol,
        favoritos: data.favoritos || []
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  return (
      <main>
        <div className="contenedor-formulario">
          <form onSubmit={handleSubmit}>
            <p>
              <button
                  type="button"
                  onClick={onNavigateLogin}
                  id="back-home"
                  aria-label="Volver"
                  title="Volver"
              >
              <span className="material-symbols-outlined">
                arrow_back
              </span>
              </button>
            </p>
            <h2>¡Bienvenid@!</h2>
            <h4>¡Sé parte de nosotros!</h4>

            {error && <p style={{ color: '#ff6b6b', marginBottom: '10px' }}>{error}</p>}

            <div className="register-group">
              <div className="email">
                <input
                    type="email"
                    placeholder="Correo Electrónico"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />
              </div>

              <div className="email">
                <input
                    type="email"
                    placeholder="Confirmar Correo Electrónico"
                    value={confirmarEmail}
                    onChange={(e) => setConfirmarEmail(e.target.value)}
                    required
                />
              </div>
            </div>

            <div className="register-group">
              <div className="password">
                <div className="password-container">
                  <input
                      type={mostrarPassword ? "text" : "password"}
                      placeholder="Contraseña (mínimo 6 caracteres)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      minLength="6"
                      required
                  />

                  <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setMostrarPassword(!mostrarPassword)}
                      aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
        <span className="material-symbols-outlined">
          {mostrarPassword ? "visibility_off" : "visibility"}
        </span>
                  </button>
                </div>
              </div>

              <div className="password">
                <div className="password-container">
                  <input
                      type={mostrarPassword ? "text" : "password"}
                      placeholder="Confirmar Contraseña"
                      value={confirmarPassword}
                      onChange={(e) => setConfirmarPassword(e.target.value)}
                      minLength="6"
                      required
                  />

                  <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setMostrarPassword(!mostrarPassword)}
                      aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
        <span className="material-symbols-outlined">
          {mostrarPassword ? "visibility_off" : "visibility"}
        </span>
                  </button>
                </div>
              </div>
            </div>

            <button id="iniciar-sesion" type="submit" disabled={cargando}>
              {cargando ? 'Creando cuenta...' : 'Crear Cuenta'}
            </button>
          </form>
        </div>
      </main>
  );
}

export default Register;