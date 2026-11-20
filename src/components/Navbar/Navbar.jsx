import { useEffect, useState } from "react";
import "./Navbar.scss";

import {
  FaShoppingCart,
  FaUser,
  FaSearch,
  FaBars,
  FaTimes,
} from "react-icons/fa";

import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

const Navbar = ({ cartCount, account, onOpenAccount, onDisconnect }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    setSearchTerm(new URLSearchParams(location.search).get("q") || "");
    setIsMenuOpen(false);
  }, [location.pathname, location.search]);

  const handleSearch = (event) => {
    event.preventDefault();
    const query = searchTerm.trim();
    navigate(query ? `/shop?q=${encodeURIComponent(query)}` : "/shop");
  };

  return (
    <>
      <div className="topbar">
        <div className="container">
          <div className="promo">Shopix · La technologie, en toute simplicité</div>

          <div className="links">
            <Link to="/pages#delivery">Livraison</Link>
            <Link to="/pages#returns">Retours</Link>
            <Link to="/pages#contact">Aide</Link>
            {account && <Link to="/profile">Mon profil</Link>}
            {account && (
              <button type="button" className="topbar-disconnect" onClick={onDisconnect}>
                Déconnexion
              </button>
            )}
          </div>
        </div>
      </div>

      <nav className="navbar">
        <div className="container nav-content">
          <Link to="/" className="logo">
            Shop<span>ix</span>
          </Link>

          <ul className={`menu${isMenuOpen ? " is-open" : ""}`}>
            <li>
              <NavLink to="/">Accueil</NavLink>
            </li>

            <li>
              <NavLink to="/shop">Boutique</NavLink>
            </li>

            <li>
              <NavLink to="/categories">Catégories</NavLink>
            </li>

            <li>
              <NavLink to="/pages">Centre d’aide</NavLink>
            </li>
            {account && (
              <li>
                <NavLink to="/account/orders">Mes commandes</NavLink>
              </li>
            )}
          </ul>

          <form className="search" role="search" onSubmit={handleSearch}>
            <input
              type="search"
              placeholder="Rechercher un produit..."
              aria-label="Rechercher un produit"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
            <button type="submit" aria-label="Lancer la recherche">
              <FaSearch />
            </button>
          </form>

          <div className="icons">
            <Link to="/cart" className="cart-link" aria-label={`Panier${cartCount ? `, ${cartCount} article(s)` : ""}`}>
              <FaShoppingCart />
              {cartCount > 0 && <span>{cartCount}</span>}
            </Link>

            <button type="button" className="profile-button" onClick={onOpenAccount}>
              <FaUser />
              {account ? <span>Compte</span> : <span>Connexion</span>}
            </button>
            <button
              type="button"
              className="mobile menu-toggle"
              onClick={() => setIsMenuOpen((open) => !open)}
              aria-label={isMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? <FaTimes /> : <FaBars />}
            </button>
          </div>
        </div>
      </nav>
    </>
  );
};

export default Navbar;