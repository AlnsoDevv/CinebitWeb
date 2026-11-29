import './Header.css';
import Logo from '../Images/Logo.png';

function Header({
  searchTerm,
  onSearchChange,
  currentUser,
  onLogout,
  onNavigate,
}) {
  return (
    <header>
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          onNavigate("home");
          window.history.pushState({}, "", "/");
        }}
      >
          <img src={Logo} width="175px" alt="LogoCineMarcos" />
      </a>
      <nav>
        <form className="search-bar" onSubmit={(e) => e.preventDefault()}>
          <span className="material-symbols-outlined icon">
              search
        </span>
          <input
            type="text"
            name="search"
            id="search"
            placeholder="Busca una película.."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </form>
          {currentUser ? (
              <div className="user-nav">

                  {currentUser.rol === "admin" && (
                      <button
                          onClick={() => onNavigate("admin")}
                          className="profile-link"
                      >
                          Administrar
                      </button>
                  )}

                  <a
                      href="#"
                      className="profile-link"
                      onClick={(e) => {
                          e.preventDefault();
                          onNavigate("perfil");
                      }}
                  >
                      {currentUser.nombre}
                  </a>

                  <button
                      onClick={onLogout}
                      className="profile-link"
                  >
                      Cerrar Sesión
                  </button>

              </div>
          ) : (
              <a
                  href="#"
                  className="profile-link"
                  onClick={(e) => {
                      e.preventDefault();
                      onNavigate("signin");
                  }}
              >
                  Mi perfil
              </a>
          )}
      </nav>
    </header>
  );
}
export default Header;
