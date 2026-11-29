import './Footer.css';
import tmdbLogo from '../Images/tmdb.svg';

function Footer() {
    return (
        <footer className="siteFooter">
            <div className="tmdbCredit">
                <img
                    src={tmdbLogo}
                    alt="TMDB"
                    className="tmdbLogo"
                />

                <p>
                    This product uses the TMDB API but is not endorsed or certified by TMDB.
                </p>
            </div>

            <p className="footerCopyright">
                © 2026 Cinebit · Proyecto académico
            </p>
        </footer>
    );
}

export default Footer;