import { useState } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation, Link } from "react-router-dom";
import { saveOrder } from "./services/api";
import { parseAmount } from "./utils/currency";

import Navbar from "./components/Navbar/Navbar";
import AccountModal from "./components/AccountModal/AccountModal";

import Home from "./pages/Home";
import Shop from "./pages/Shop";
import Categories from "./pages/Categories";
import Pages from "./pages/Pages";
import Cart from "./pages/Cart";
import Admin from "./pages/Admin";
import ThankYou from "./pages/ThankYou";
import AccountOrders from "./pages/AccountOrders";
import Profile from "./pages/Profile";

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminPage = location.pathname === "/admin";

  // ==========================================
  // RÉCUPÉRER LE COMPTE CONNECTÉ
  // ==========================================

  const getStoredAccount = () => {
    if (typeof window === "undefined") {
      return null;
    }

    const saved = window.localStorage.getItem("shopio-account");

    if (!saved) {
      return null;
    }

    try {
      const storedAccount = JSON.parse(saved);
      if (
        !storedAccount ||
        typeof storedAccount !== "object" ||
        typeof storedAccount.token !== "string" ||
        !storedAccount.token ||
        typeof (storedAccount.phone || storedAccount.username) !== "string" ||
        !(storedAccount.phone || storedAccount.username).trim()
      ) {
        window.localStorage.removeItem("shopio-account");
        return null;
      }

      const safeAccount = {
        phone: (storedAccount.phone || storedAccount.username).trim(),
        ...(storedAccount.backendId ? { backendId: storedAccount.backendId } : {}),
        ...(typeof storedAccount.email === "string" ? { email: storedAccount.email } : {}),
        token: storedAccount.token,
        ...(storedAccount.provider ? { provider: storedAccount.provider } : {}),
      };

      window.localStorage.setItem("shopio-account", JSON.stringify(safeAccount));
      return safeAccount;
    } catch {
      window.localStorage.removeItem("shopio-account");
      return null;
    }
  };

  const [account, setAccount] = useState(() => getStoredAccount());

  // ==========================================
  // PANIER
  // Le panier reste local au navigateur
  // ==========================================

  const [cart, setCart] = useState(() => {
    if (typeof window === "undefined") {
      return [];
    }

    const saved = window.localStorage.getItem("shopio-cart");

    if (!saved) {
      return [];
    }

    try {
      return JSON.parse(saved);
    } catch {
      return [];
    }
  });

  // ==========================================
  // ÉTATS
  // ==========================================

  const [isAccountModalOpen, setIsAccountModalOpen] =
    useState(false);

  const [successMessage, setSuccessMessage] =
    useState("");

  const [pendingAction, setPendingAction] =
    useState(null);

  const handleDisconnect = () => {
    setAccount(null);
    setPendingAction(null);

    if (typeof window !== "undefined") {
      window.localStorage.removeItem("shopio-account");
    }

    setSuccessMessage("Compte déconnecté.");
  };

  // ==========================================
  // SAUVEGARDER LE COMPTE ACTUEL
  // ==========================================

  const persistAccount = (nextAccount) => {
    if (!nextAccount) {
      return;
    }

    window.localStorage.setItem(
      "shopio-account",
      JSON.stringify(nextAccount)
    );
  };

  // ==========================================
  // OUVRIR LE MODAL DE COMPTE
  // ==========================================

  const openAccountModal = (action = null) => {
    setPendingAction(() => action);
    setIsAccountModalOpen(true);
  };

  // ==========================================
  // CONNEXION / INSCRIPTION RÉUSSIE
  // ==========================================

  const handleAccountSuccess = (nextAccount) => {
    if (!nextAccount) {
      return;
    }

    // On conserve uniquement le compte actuellement
    // connecté dans le navigateur.
    persistAccount(nextAccount);

    setAccount(nextAccount);

    setIsAccountModalOpen(false);

    setSuccessMessage(
      "Compte connecté. Vous pouvez continuer votre achat."
    );

    if (pendingAction) {
      const action = pendingAction;

      setPendingAction(null);

      action(nextAccount);
    }
  };

  // ==========================================
  // AJOUTER UN PRODUIT AU PANIER
  // ==========================================

  const addToCart = (
    product,
    currentAccount = account
  ) => {
    const activeAccount =
      currentAccount || getStoredAccount();

    if (!activeAccount) {
      openAccountModal((createdAccount) => {
        addToCart(product, createdAccount);
      });

      return;
    }

    setAccount(activeAccount);

    persistAccount(activeAccount);

    setCart((prev) => {
      const nextCart = [
        ...prev,
        {
          ...product,
          addedAt: Date.now(),
        },
      ];

      window.localStorage.setItem(
        "shopio-cart",
        JSON.stringify(nextCart)
      );

      return nextCart;
    });

    setSuccessMessage(
      `${product.name} a été ajouté à votre panier.`
    );
  };

  // ==========================================
  // ACHETER MAINTENANT
  // ==========================================

  const buyNow = (
    product,
    currentAccount = account
  ) => {
    const activeAccount =
      currentAccount || getStoredAccount();

    if (!activeAccount) {
      openAccountModal((createdAccount) => {
        buyNow(product, createdAccount);
      });

      return;
    }

    setAccount(activeAccount);

    persistAccount(activeAccount);

    setCart((prev) => {
      const nextCart = [
        ...prev,
        {
          ...product,
          addedAt: Date.now(),
        },
      ];

      window.localStorage.setItem(
        "shopio-cart",
        JSON.stringify(nextCart)
      );

      return nextCart;
    });

    setSuccessMessage(
      `${product.name} a été ajouté au panier. Vous pouvez finaliser votre commande.`
    );
  };

  // ==========================================
  // SUPPRIMER DU PANIER
  // ==========================================

  const removeFromCart = (productId) => {
    setCart((prev) => {
      const nextCart = prev.filter(
        (item) => item.id !== productId
      );

      window.localStorage.setItem(
        "shopio-cart",
        JSON.stringify(nextCart)
      );

      return nextCart;
    });
  };

  // ==========================================
  // FINALISER LA COMMANDE
  // ==========================================

  const checkout = async (paymentDetails = {}) => {
    const activeAccount =
      account || getStoredAccount();

    // ------------------------------------------
    // Vérification du compte
    // ------------------------------------------

    if (!activeAccount) {
      openAccountModal();
      return;
    }

    // ------------------------------------------
    // Vérification du panier
    // ------------------------------------------

    if (cart.length === 0) {
      setSuccessMessage(
        "Votre panier est vide. Ajoutez un produit avant de commander."
      );

      return;
    }

    setAccount(activeAccount);

    persistAccount(activeAccount);

    // ------------------------------------------
    // Référence de commande
    // ------------------------------------------

    const reference = `SHOP-${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}-${window.crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    // ------------------------------------------
    // Calcul du total
    // ------------------------------------------

    const total = cart.reduce((sum, item) => {
      return sum + parseAmount(item.price);
    }, 0);
    const shipping = cart.length > 0 ? 9.99 : 0;

    // ------------------------------------------
    // Données de commande
    // ------------------------------------------

    const purchase = {
      reference,
      total: total + shipping,
      paymentMethod: paymentDetails.paymentMethod || "MVola",
      transactionReference: String(paymentDetails.transactionReference || "").trim(),
      items: cart.map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description || "",
        image: item.image || "",
        price: item.price,
      })),
    };

    // ------------------------------------------
    // ENVOI AU BACKEND / SQLITE
    // ------------------------------------------

    try {
      const savedOrder = await saveOrder(purchase, activeAccount.token);
      const confirmedOrder = {
        ...purchase,
        id: savedOrder.id,
        reference: savedOrder.reference,
        total: savedOrder.total,
        transactionReference: savedOrder.transactionReference,
        paymentStatus: savedOrder.paymentStatus,
        orderStatus: savedOrder.orderStatus,
      };

      setSuccessMessage(
        `${savedOrder.paymentReconciliationPending
          ? "Commande enregistrée, mais la vérification automatique du paiement a échoué"
          : savedOrder.paymentStatus === "verified"
            ? "Commande enregistrée et paiement confirmé"
            : savedOrder.paymentStatus === "review"
              ? "Commande enregistrée ; le paiement reçu après l’expiration doit être vérifié manuellement"
              : "Commande enregistrée ; paiement en attente de vérification"}. Référence ${confirmedOrder.reference}.`
      );

      // Vider le panier seulement si SQLite
      // a accepté la commande.
      setCart([]);

      window.localStorage.setItem(
        "shopio-cart",
        JSON.stringify([])
      );

      navigate("/thank-you", { state: { order: confirmedOrder } });
      return confirmedOrder;
    } catch (error) {
      console.error(
        "Erreur d'enregistrement de commande :",
        error
      );

      const orderError = new Error(
        error.message ||
          "Impossible d'enregistrer la commande sur le serveur. Vérifiez que le backend est disponible."
      );
      setSuccessMessage(orderError.message);
      throw orderError;
    }
  };

  // ==========================================
  // AFFICHAGE
  // ==========================================

  return (
    <>
      {!isAdminPage && (
        <Navbar
          cartCount={cart.length}
          account={account}
          onOpenAccount={() =>
            openAccountModal()
          }
          onDisconnect={handleDisconnect}
        />
      )}

      <Routes>

        {/* ======================================
            ACCUEIL
        ====================================== */}

        <Route
          path="/"
          element={
            <Home
              onAddToCart={addToCart}
              onBuyNow={buyNow}
              message={successMessage}
              clearMessage={() =>
                setSuccessMessage("")
              }
            />
          }
        />

        {/* ======================================
            BOUTIQUE
        ====================================== */}

        <Route
          path="/shop"
          element={
            <Shop
              onAddToCart={addToCart}
              onBuyNow={buyNow}
              message={successMessage}
              clearMessage={() =>
                setSuccessMessage("")
              }
            />
          }
        />

        {/* ======================================
            CATÉGORIES
        ====================================== */}

        <Route
          path="/categories"
          element={<Categories />}
        />

        {/* ======================================
            PROMOTIONS
        ====================================== */}

        <Route path="/deals" element={<Navigate to="/shop" replace />} />

        {/* ======================================
            PAGES
        ====================================== */}

        <Route
          path="/pages"
          element={<Pages />}
        />

        {/* ======================================
            ADMIN
        ====================================== */}

        <Route
          path="/admin"
          element={<Admin />}
        />

        {/* ======================================
            MES COMMANDES
        ====================================== */}

        <Route
          path="/account/orders"
          element={
            <AccountOrders
              account={account}
            />
          }
        />

        <Route
          path="/profile"
          element={
            <Profile
              account={account}
              onOpenAccount={() => openAccountModal()}
              onDisconnect={handleDisconnect}
            />
          }
        />

        {/* ======================================
            CONFIRMATION
        ====================================== */}

        <Route
          path="/thank-you"
          element={<ThankYou />}
        />

        {/* ======================================
            PANIER
        ====================================== */}

        <Route
          path="/cart"
          element={
            <Cart
              cart={cart}
              account={account}
              onRemove={removeFromCart}
              onCheckout={checkout}
              message={successMessage}
              clearMessage={() =>
                setSuccessMessage("")
              }
            />
          }
        />

        <Route
          path="*"
          element={
            <main className="page not-found-page">
              <div className="page-header">
                <span className="eyebrow">SHOPIX · 404</span>
                <h1>Cette page est introuvable</h1>
                <p>Le lien a peut-être changé. Retrouvez facilement la boutique ou l’accueil.</p>
                <Link to="/">Retour à l’accueil</Link>
              </div>
            </main>
          }
        />

      </Routes>

      {!isAdminPage && <footer className="site-footer">
        <div className="site-footer-brand">
          <Link to="/" aria-label="Shopix, accueil">
            <strong>Shop<span>ix</span></strong>
          </Link>
          <p>Une sélection de téléphones, casques et écouteurs pour vos usages du quotidien.</p>
        </div>

        <nav className="site-footer-column" aria-label="Découvrir Shopix">
          <h2>Découvrir</h2>
          <Link to="/shop">La boutique</Link>
          <Link to="/categories">Catégories</Link>
          <Link to="/shop?category=phones">Téléphones</Link>
        </nav>

        <nav className="site-footer-column" aria-label="Votre compte">
          <h2>Votre compte</h2>
          <Link to="/profile">Mon profil</Link>
          <Link to="/account/orders">Mes commandes</Link>
          <Link to="/cart">Mon panier ({cart.length})</Link>
        </nav>

        <nav className="site-footer-column" aria-label="Informations et aide">
          <h2>Aide et informations</h2>
          <Link to="/pages#delivery">Livraison</Link>
          <Link to="/pages#returns">Retours</Link>
          <Link to="/pages#contact">Centre d’aide</Link>
        </nav>

        <p className="site-footer-note">
          Les paiements MVola restent en attente jusqu’à vérification du transfert par le vendeur.
        </p>
      </footer>}

      {/* ========================================
          MODAL COMPTE
      ======================================== */}

      {!isAdminPage && (
        <AccountModal
          isOpen={isAccountModalOpen}
          onClose={() => {
            setIsAccountModalOpen(false);
            setPendingAction(null);
          }}
          onSuccess={handleAccountSuccess}
        />
      )}
    </>
  );
}

export default App;