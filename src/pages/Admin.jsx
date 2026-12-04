import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaArrowRight,
  FaBoxOpen,
  FaChartBar,
  FaChartLine,
  FaChartPie,
  FaCheck,
  FaChevronLeft,
  FaChevronRight,
  FaCog,
  FaExclamationTriangle,
  FaLock,
  FaSignOutAlt,
  FaShoppingBag,
  FaSyncAlt,
  FaTachometerAlt,
  FaTrash,
  FaUsers,
} from "react-icons/fa";
import {
  adminLogin,
  deleteOrder,
  deleteUser,
  fetchOrders,
  fetchInventory,
  fetchPaymentAlerts,
  fetchUsers,
  resolveLatePaymentAlert,
  syncAdminCatalog,
  updateProductStock,
  updateOrderStatus,
  verifyOrderPayment,
} from "../services/api";
import { catalogProducts } from "./Shop";
import "../styles/pages.scss";
import "../styles/Admin.scss";

const getOrderItems = (purchase) =>
  Array.isArray(purchase.items)
    ? purchase.items.map((item) =>
        typeof item === "string" ? { name: item } : item || {}
      )
    : [];

const formatDate = (value) => {
  if (!value) return "Date non renseignée";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date non renseignée"
    : date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
};

const formatMoney = (value) =>
  `${Number(value || 0).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    })} Ar`;

const orderStatusLabels = {
  awaiting_payment: "En attente de paiement",
  paid: "Payée",
  preparing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
  refunded: "Remboursée",
};

const orderStatusChoices = {
  awaiting_payment: ["cancelled"],
  paid: ["preparing"],
  preparing: ["shipped"],
  shipped: ["delivered"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

const getSparklinePoints = (values) => {
  const maximum = Math.max(...values, 1);
  return values
    .map((value, index) => {
      const x = values.length > 1 ? (index / (values.length - 1)) * 100 : 50;
      const y = 30 - (value / maximum) * 24;
      return `${x},${y}`;
    })
    .join(" ");
};

const Admin = () => {
  const [adminToken, setAdminToken] = useState(
    () => window.sessionStorage.getItem("shopix-admin-token") || ""
  );
  const [form, setForm] = useState({ phone: "", password: "" });
  const [users, setUsers] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [paymentAlerts, setPaymentAlerts] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [inventoryLoaded, setInventoryLoaded] = useState(false);
  const [stockDrafts, setStockDrafts] = useState({});
  const [loadError, setLoadError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [pendingAction, setPendingAction] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [orderPage, setOrderPage] = useState(0);
  const [productPage, setProductPage] = useState(0);
  const inventorySeedInProgress = useRef(false);

  const normalizeUsers = (list) =>
    Array.isArray(list)
      ? list.map((user) => ({
          id: user.id || user.backendId || user.createdAt,
          phone: user.username || user.phone || user.email || "Inconnu",
          createdAt: user.createdAt || null,
        }))
      : [];

  const loadData = async (token = adminToken) => {
    setIsRefreshing(true);
    setLoadError("");
    try {
      const [backendUsers, backendOrders] = await Promise.all([
        fetchUsers(token),
        fetchOrders(token),
      ]);
      let backendInventory = await fetchInventory(token);
      const inventoryById = new Map(
        backendInventory.map((product) => [Number(product.id), product])
      );
      const productsToSync = catalogProducts.filter((product) => {
        const existing = inventoryById.get(Number(product.id));
        return (
          !existing ||
          existing.name !== product.name ||
          Number(existing.price) !== Number(product.price) ||
          existing.category !== product.category ||
          existing.image !== product.image
        );
      });
      if (productsToSync.length > 0 && !inventorySeedInProgress.current) {
        inventorySeedInProgress.current = true;
        try {
          const syncResult = await syncAdminCatalog(productsToSync, token);
          if (syncResult.synchronized !== productsToSync.length) {
            throw new Error("Le serveur n’a pas pu synchroniser tout le catalogue.");
          }
          backendInventory = await fetchInventory(token);
        } finally {
          inventorySeedInProgress.current = false;
        }
      }
      setUsers(normalizeUsers(backendUsers));
      setPurchases(backendOrders);
      setInventory(backendInventory);
      setStockDrafts(Object.fromEntries(
        backendInventory.map((product) => [product.id, String(product.stock_on_hand)])
      ));
      try {
        setPaymentAlerts(await fetchPaymentAlerts(token));
      } catch (error) {
        if (error.status !== 404) throw error;
        setPaymentAlerts([]);
        setLoadError(
          "Les alertes de paiement automatique ne sont pas encore disponibles : le backend Shopix doit être déployé."
        );
      }
      setOrderPage(0);
      setProductPage(0);
    } catch (error) {
      if (error.status === 401) {
        window.sessionStorage.removeItem("shopix-admin-token");
        setAdminToken("");
      }
      setLoadError(
        error.message ||
          "Impossible de charger les données d’administration depuis le serveur."
      );
      setUsers([]);
      setPurchases([]);
      setPaymentAlerts([]);
    } finally {
      setInventoryLoaded(true);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (!adminToken) return undefined;
    loadData(adminToken);
    const refreshTimer = window.setInterval(() => loadData(adminToken), 15000);
    return () => window.clearInterval(refreshTimer);
  }, [adminToken]);

  useEffect(() => {
    if (activeSection !== "inventory") return;
    document.getElementById("inventory")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [activeSection]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoadError("");
    try {
      const result = await adminLogin({
        username: form.phone,
        password: form.password,
      });

      if (!result.token) {
        throw new Error("Le serveur n’a pas fourni de session administrateur.");
      }

      window.sessionStorage.setItem("shopix-admin-token", result.token);
      setAdminToken(result.token);
      setForm({ phone: "", password: "" });
    } catch (error) {
      setLoadError(error.message || "Identifiants administrateur incorrects.");
    }
  };

  const handleLogout = () => {
    window.sessionStorage.removeItem("shopix-admin-token");
    setAdminToken("");
    setUsers([]);
    setPurchases([]);
    setPaymentAlerts([]);
    setLoadError("");
    setActionMessage("");
  };

  const handleDeleteUser = async (user) => {
    if (
      !window.confirm(
        `Supprimer le compte « ${user.phone} » ? Les commandes enregistrées seront conservées.`
      )
    ) {
      return;
    }

    setPendingAction(`user-${user.id}`);
    setActionMessage("");
    setLoadError("");
    try {
      await deleteUser(user.id, adminToken);
      setUsers((currentUsers) =>
        currentUsers.filter((currentUser) => currentUser.id !== user.id)
      );
      setActionMessage(
        "Le compte a été supprimé. Son historique de commandes est conservé."
      );
    } catch (error) {
      setLoadError(error.message || "Impossible de supprimer ce compte.");
    } finally {
      setPendingAction("");
    }
  };

  const handleDeleteOrder = async (purchase) => {
    if (
      !window.confirm(
        `Supprimer la commande ${purchase.reference} et son historique d’achat ?`
      )
    ) {
      return;
    }

    setPendingAction(`order-${purchase.id}`);
    setActionMessage("");
    setLoadError("");
    try {
      await deleteOrder(purchase.id, adminToken);
      setPurchases((currentPurchases) =>
        currentPurchases.filter(
          (currentPurchase) => currentPurchase.id !== purchase.id
        )
      );
      setActionMessage("La commande et son historique d’achat ont été supprimés.");
    } catch (error) {
      setLoadError(error.message || "Impossible de supprimer cette commande.");
    } finally {
      setPendingAction("");
    }
  };

  const handleVerifyPayment = async (purchase) => {
    if (!purchase.transaction_reference) {
      setLoadError("Impossible de vérifier ce paiement : aucune référence MVola n’est enregistrée.");
      return;
    }

    const receivedReference = window.prompt(
      "Saisissez la référence MVola reçue.",
      purchase.transaction_reference
    );
    if (receivedReference === null) {
      return;
    }
    const receivedAmountValue = window.prompt(
      "Saisissez le montant reçu en Ariary.",
      String(purchase.total)
    );
    if (receivedAmountValue === null) {
      return;
    }
    const receivedAmount = Number(receivedAmountValue.replace(",", "."));
    if (!receivedReference.trim() || !Number.isFinite(receivedAmount)) {
      setLoadError("La référence et le montant reçus doivent être renseignés.");
      return;
    }

    setPendingAction(`payment-${purchase.id}`);
    setActionMessage("");
    setLoadError("");
    try {
      const result = await verifyOrderPayment(
        purchase.id,
        adminToken,
        receivedReference,
        receivedAmount
      );
      setPurchases((currentPurchases) =>
        currentPurchases.map((currentPurchase) =>
          currentPurchase.id === purchase.id
            ? {
                ...currentPurchase,
                payment_status: result.order.payment_status,
                order_status: result.order.order_status,
              }
            : currentPurchase
        )
      );
      setActionMessage("Le paiement MVola a été validé après vérification de la référence.");
    } catch (error) {
      setLoadError(error.message || "Impossible de vérifier ce paiement.");
    } finally {
      setPendingAction("");
    }
  };

  const handleUpdateOrderStatus = async (purchase, status) => {
    if (status === "cancelled" &&
        !window.confirm(`Annuler la commande ${purchase.reference} ?`)) {
      return;
    }

    setPendingAction(`status-${purchase.id}`);
    setActionMessage("");
    setLoadError("");
    try {
      const result = await updateOrderStatus(purchase.id, status, adminToken);
      setPurchases((current) =>
        current.map((order) =>
          order.id === purchase.id
            ? { ...order, order_status: result.order_status }
            : order
        )
      );
      setActionMessage(`Commande ${purchase.reference} : ${orderStatusLabels[status]}.`);
    } catch (error) {
      setLoadError(error.message || "Impossible de modifier le statut de la commande.");
    } finally {
      setPendingAction("");
    }
  };

  const handleResolveLatePayment = async (alert, action) => {
    const confirmation = action === "fulfill"
      ? `Après vérification du transfert ${alert.transaction_reference} sur MVola, voulez-vous accepter la commande n° ${alert.order_id} si le stock est suffisant ?`
      : `Confirmez-vous que le remboursement du transfert ${alert.transaction_reference} a déjà été effectué manuellement via MVola ?`;
    if (!window.confirm(confirmation)) return;

    setPendingAction(`alert-${alert.id}`);
    setActionMessage("");
    setLoadError("");
    try {
      const result = await resolveLatePaymentAlert(alert.id, action, adminToken);
      setPaymentAlerts((current) =>
        current.filter((currentAlert) => currentAlert.id !== alert.id)
      );
      setPurchases((current) =>
        current.map((purchase) =>
          purchase.id === result.order.id
            ? {
                ...purchase,
                payment_status: result.order.payment_status,
                order_status: result.order.order_status,
              }
            : purchase
        )
      );
      if (result.inventory.length > 0) {
        setInventory((current) =>
          current.map((product) => {
            const updated = result.inventory.find((item) => item.id === product.id);
            return updated ? { ...product, ...updated } : product;
          })
        );
      }
      setActionMessage(result.message);
    } catch (error) {
      setLoadError(error.message || "Impossible de traiter ce paiement tardif.");
    } finally {
      setPendingAction("");
    }
  };

  const handleSaveStock = async (product) => {
    const stockOnHand = Number(stockDrafts[product.id]);
    if (!Number.isSafeInteger(stockOnHand) || stockOnHand < 0) {
      setLoadError("Saisissez une quantité entière positive ou nulle.");
      return;
    }

    setPendingAction(`stock-${product.id}`);
    setLoadError("");
    setActionMessage("");
    try {
      const updated = await updateProductStock(product.id, stockOnHand, adminToken);
      setInventory((current) =>
        current.map((item) => item.id === updated.id ? { ...item, ...updated } : item)
      );
      setStockDrafts((current) => ({
        ...current,
        [updated.id]: String(updated.stock_on_hand),
      }));
      setActionMessage(`Stock de « ${updated.name} » mis à jour.`);
    } catch (error) {
      setLoadError(error.message || "Impossible de mettre à jour le stock.");
    } finally {
      setPendingAction("");
    }
  };

  const stats = useMemo(() => {
    const totalRevenue = purchases.reduce(
      (sum, purchase) => sum + (purchase.payment_status === "verified" ? Number(purchase.total || 0) : 0),
      0
    );
    return {
      accounts: users.length,
      purchases: purchases.length,
      totalRevenue,
      averageOrder: purchases.length ? totalRevenue / purchases.length : 0,
    };
  }, [purchases, users.length]);

  const monthlyStats = useMemo(() => {
    const currentMonth = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() - 5 + index,
        1
      );
      return {
        key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
        label: date.toLocaleDateString("fr-FR", { month: "short" }),
        revenue: 0,
        orders: 0,
        customers: 0,
      };
    });
    const monthsByKey = new Map(months.map((month) => [month.key, month]));

    purchases.forEach((purchase) => {
      const date = new Date(purchase.created_at);
      if (Number.isNaN(date.getTime())) return;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const month = monthsByKey.get(key);
      if (month) {
        if (purchase.payment_status === "verified") {
          month.revenue += Number(purchase.total || 0);
        }
        month.orders += 1;
      }
    });

    users.forEach((user) => {
      if (!user.createdAt) return;
      const date = new Date(user.createdAt);
      if (Number.isNaN(date.getTime())) return;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const month = monthsByKey.get(key);
      if (month) month.customers += 1;
    });

    return months;
  }, [purchases, users]);

  const productStats = useMemo(() => {
    const products = new Map();
    purchases.forEach((purchase) => {
      getOrderItems(purchase).forEach((item) => {
        const name = item.name || "Article acheté";
        const current = products.get(name) || {
          name,
          image: item.image || "",
          count: 0,
        };
        current.count += 1;
        if (!current.image && item.image) current.image = item.image;
        products.set(name, current);
      });
    });
    return [...products.values()].sort((a, b) => b.count - a.count);
  }, [purchases]);

  const recentOrders = useMemo(
    () => [...purchases].sort(
      (a, b) =>
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
    ),
    [purchases]
  );
  const orderPageCount = Math.max(1, Math.ceil(recentOrders.length / 6));
  const safeOrderPage = Math.min(orderPage, orderPageCount - 1);
  const visibleOrders = recentOrders.slice(safeOrderPage * 6, safeOrderPage * 6 + 6);
  const productPageCount = Math.max(1, Math.ceil(productStats.length / 6));
  const safeProductPage = Math.min(productPage, productPageCount - 1);
  const visibleProducts = productStats.slice(safeProductPage * 6, safeProductPage * 6 + 6);

  const maxRevenue = Math.max(...monthlyStats.map((month) => month.revenue), 1);
  const chartPoints = monthlyStats
    .map((month, index) => {
      const x = 14 + index * 112;
      const y = 156 - (month.revenue / maxRevenue) * 124;
      return `${x},${y}`;
    })
    .join(" ");
  const monthRevenueTotal = monthlyStats.reduce(
    (sum, month) => sum + month.revenue,
    0
  );
  let donutOffset = 0;
  const donutSegments = monthlyStats.map((month, index) => {
    const percent = monthRevenueTotal
      ? (month.revenue / monthRevenueTotal) * 100
      : 100 / monthlyStats.length;
    const segment = {
      ...month,
      percent,
      color: ["#15d9df", "#168aab", "#5266ee", "#8456f2", "#bb51d4", "#22a9cd"][index],
      offset: donutOffset,
    };
    donutOffset += percent;
    return segment;
  });
  const donutBackground = monthRevenueTotal
    ? `conic-gradient(${donutSegments
        .map(
          (segment) =>
            `${segment.color} ${segment.offset}% ${segment.offset + segment.percent}%`
        )
        .join(", ")})`
    : "#26333b";

  const navigateToSection = (event, section) => {
    event.preventDefault();
    setActiveSection(section);
    window.history.replaceState(null, "", `#${section}`);
    document.getElementById(section)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  if (!adminToken) {
    return (
      <main className="page admin-page admin-login-page">
        <div className="admin-login-card">
          <div className="admin-brand">
            <span className="admin-brand-mark">S</span>
            <span>SHOP<span>IX</span></span>
          </div>
          <div className="admin-login-icon"><FaLock /></div>
          <span className="admin-kicker">ESPACE SÉCURISÉ</span>
          <h1>Administration</h1>
          <p>Connectez-vous pour gérer les comptes et les commandes Shopix.</p>
          <form onSubmit={handleLogin}>
            <label htmlFor="admin-username">Identifiant administrateur</label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              placeholder="Votre identifiant"
              value={form.phone}
              onChange={(event) =>
                setForm({ ...form, phone: event.target.value })
              }
              required
            />
            <label htmlFor="admin-password">Mot de passe</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              placeholder="Votre mot de passe"
              value={form.password}
              onChange={(event) =>
                setForm({ ...form, password: event.target.value })
              }
              required
            />
            {loadError && <div className="admin-error">{loadError}</div>}
            <button type="submit">Se connecter <FaArrowRight /></button>
          </form>
          <Link to="/" className="admin-login-back">Retour à la boutique</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-shell" id="dashboard">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand" aria-label="Shopix, retour à la boutique">
          <span className="admin-brand-mark">S</span>
          <span>SHOP<span>IX</span></span>
        </Link>
        <span className="admin-sidebar-label">ESPACE ADMIN</span>
        <nav className="admin-side-nav" aria-label="Navigation administration">
          <a className={activeSection === "dashboard" ? "is-active" : ""} href="#dashboard" onClick={(event) => navigateToSection(event, "dashboard")}><FaTachometerAlt /> Tableau de bord</a>
          <a className={activeSection === "orders" ? "is-active" : ""} href="#orders" onClick={(event) => navigateToSection(event, "orders")}><FaShoppingBag /> Commandes <span>{stats.purchases}</span></a>
          <a className={activeSection === "products" ? "is-active" : ""} href="#products" onClick={(event) => navigateToSection(event, "products")}><FaBoxOpen /> Produits</a>
          <a className={activeSection === "inventory" ? "is-active" : ""} href="#inventory" onClick={(event) => navigateToSection(event, "inventory")}><FaBoxOpen /> Stock</a>
          <a className={activeSection === "customers" ? "is-active" : ""} href="#customers" onClick={(event) => navigateToSection(event, "customers")}><FaUsers /> Clients <span>{stats.accounts}</span></a>
          <a className={activeSection === "analytics" ? "is-active" : ""} href="#analytics" onClick={(event) => navigateToSection(event, "analytics")}><FaChartBar /> Analyses</a>
          <button type="button" onClick={() => loadData(adminToken)} disabled={isRefreshing}>
            <FaCog /> Actualiser les données
          </button>
        </nav>
        <div className="admin-sidebar-bottom">
          <Link to="/"><FaArrowRight /> Voir la boutique</Link>
          <button type="button" onClick={handleLogout}><FaSignOutAlt /> Déconnexion</button>
          <div className="admin-sidebar-user">
            <span className="admin-avatar">A</span>
            <span><strong>Administrateur</strong><small>Compte sécurisé</small></span>
          </div>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">Shopix <span>/</span> Administration</div>
          <div className="admin-topbar-actions">
            <span className="admin-live"><i /> Console sécurisée</span>
            <button
              type="button"
              className="admin-refresh-button"
              onClick={() => loadData(adminToken)}
              disabled={isRefreshing}
            >
              <FaSyncAlt className={isRefreshing ? "is-spinning" : ""} />
              {isRefreshing ? "Actualisation…" : "Actualiser"}
            </button>
            <button type="button" className="admin-top-avatar" onClick={handleLogout} aria-label="Se déconnecter" title="Se déconnecter">A</button>
          </div>
        </header>

        <div className="admin-content">
          <section className="admin-page-heading">
            <div>
              <span className="admin-kicker">VOTRE ESPACE DE PILOTAGE</span>
              <h1>Tableau de bord</h1>
              <p>Suivez les ventes, les commandes et l’activité de vos clients.</p>
            </div>
            <span className="admin-today">
              {new Date().toLocaleDateString("fr-FR", {
                weekday: "long", day: "numeric", month: "long", year: "numeric",
              })}
            </span>
          </section>

          {loadError && <div className="admin-error" role="alert">{loadError}</div>}
          {actionMessage && <div className="admin-success" role="status">{actionMessage}</div>}

          {paymentAlerts.length > 0 && (
            <section className="admin-payment-alerts" role="alert" aria-live="assertive">
              <div className="admin-payment-alerts-heading">
                <FaExclamationTriangle />
                <div>
                  <h2>Paiements à traiter</h2>
                  <p>{paymentAlerts.length} transfert(s) à vérifier</p>
                </div>
              </div>
              <ul>
                {paymentAlerts.map((alert) => (
                  <li key={alert.id}>
                    <strong>Référence reçue : {alert.transaction_reference}</strong>
                    {alert.expected_reference && (
                      <span>Référence saisie : {alert.expected_reference}</span>
                    )}
                    <span>{alert.message}</span>
                    <small>
                      Reçu : {formatMoney(alert.amount)}
                      {alert.expected_amount !== null && alert.expected_amount !== undefined
                        ? ` · Attendu : ${formatMoney(alert.expected_amount)}`
                        : ""}
                      {alert.order_id ? ` · Commande n° ${alert.order_id}` : ""}
                      {alert.sender_phone ? ` · Client : ${alert.sender_phone}` : ""}
                      {` · ${formatDate(alert.created_at)}`}
                    </small>
                    {alert.alert_type === "late_payment" && (
                      <div className="admin-payment-alert-actions">
                        <button
                          type="button"
                          disabled={Boolean(pendingAction)}
                          onClick={() => handleResolveLatePayment(alert, "fulfill")}
                        >
                          {pendingAction === `alert-${alert.id}` ? "Traitement…" : "Accepter si stock disponible"}
                        </button>
                        <button
                          type="button"
                          className="is-refund"
                          disabled={Boolean(pendingAction)}
                          onClick={() => handleResolveLatePayment(alert, "refunded")}
                        >
                          Confirmer le remboursement effectué
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {activeSection === "inventory" && (
            <section className="admin-panel-card admin-inventory-panel" id="inventory">
            <div className="admin-panel-heading">
              <div><h2>Gestion du stock</h2><p>Le stock est décrémenté lorsque le paiement est vérifié.</p></div>
              <span className="admin-count-badge">{inventory.length} articles</span>
            </div>
            {inventory.length ? (
              <div className="admin-inventory-table-wrap">
                <table className="admin-inventory-table">
                  <thead>
                    <tr>
                      <th>PRODUIT</th>
                      <th>EN STOCK</th>
                      <th>RÉSERVÉ</th>
                      <th>DISPONIBLE</th>
                      <th>QUANTITÉ À DÉFINIR</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {inventory.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <span className="admin-inventory-product">
                            {product.image && <img src={product.image} alt="" loading="lazy" />}
                            <strong>{product.name}</strong>
                          </span>
                        </td>
                        <td>{product.stock_on_hand}</td>
                        <td>{product.reserved}</td>
                        <td>{product.available}</td>
                        <td>
                          <input
                            type="number"
                            min={product.reserved}
                            step="1"
                            value={stockDrafts[product.id] ?? ""}
                            onChange={(event) =>
                              setStockDrafts((current) => ({
                                ...current,
                                [product.id]: event.target.value,
                              }))
                            }
                            aria-label={`Stock disponible pour ${product.name}`}
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="admin-stock-save"
                            onClick={() => handleSaveStock(product)}
                            disabled={pendingAction === `stock-${product.id}`}
                          >
                            {pendingAction === `stock-${product.id}` ? "Enregistrement…" : "Enregistrer"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="admin-empty-state">
                <FaBoxOpen />
                <p>{inventoryLoaded ? "Aucun produit n’est disponible dans le stock." : "Le catalogue est en cours de chargement."}</p>
              </div>
            )}
            </section>
          )}

          <section className="admin-stats-grid" aria-label="Indicateurs clés">
            <article className="admin-stat-card stat-cyan">
              <div className="admin-stat-top"><span>Chiffre d’affaires</span><i><FaChartLine /></i></div>
              <strong>{formatMoney(stats.totalRevenue)}</strong>
              <small><FaChartLine /> Total des commandes enregistrées</small>
              <svg className="admin-stat-spark" viewBox="0 0 100 36" aria-hidden="true"><polyline points={getSparklinePoints(monthlyStats.map((month) => month.revenue))} /></svg>
            </article>
            <article className="admin-stat-card stat-purple">
              <div className="admin-stat-top"><span>Commandes</span><i><FaShoppingBag /></i></div>
              <strong>{stats.purchases.toLocaleString("fr-FR")}</strong>
              <small><FaShoppingBag /> Achats enregistrés</small>
              <svg className="admin-stat-spark" viewBox="0 0 100 36" aria-hidden="true"><polyline points={getSparklinePoints(monthlyStats.map((month) => month.orders))} /></svg>
            </article>
            <article className="admin-stat-card stat-blue">
              <div className="admin-stat-top"><span>Clients</span><i><FaUsers /></i></div>
              <strong>{stats.accounts.toLocaleString("fr-FR")}</strong>
              <small><FaUsers /> Comptes clients enregistrés</small>
              <svg className="admin-stat-spark" viewBox="0 0 100 36" aria-hidden="true"><polyline points={getSparklinePoints(monthlyStats.map((month) => month.customers))} /></svg>
            </article>
            <article className="admin-stat-card stat-green">
              <div className="admin-stat-top"><span>Panier moyen</span><i><FaChartPie /></i></div>
              <strong>{formatMoney(stats.averageOrder)}</strong>
              <small><FaChartPie /> Chiffre d’affaires / commandes</small>
              <svg className="admin-stat-spark" viewBox="0 0 100 36" aria-hidden="true"><polyline points={getSparklinePoints(monthlyStats.map((month) => month.orders ? month.revenue / month.orders : 0))} /></svg>
            </article>
          </section>

          <section className="admin-analytics-grid" id="analytics">
            <article className="admin-panel-card admin-revenue-panel">
              <div className="admin-panel-heading">
                <div><h2>Évolution des ventes</h2><p>Chiffre d’affaires mensuel · 6 derniers mois</p></div>
                <span className="admin-panel-tag"><i /> Revenus</span>
              </div>
              <div className="admin-chart-layout">
                <div className="admin-line-chart">
                  <div className="admin-chart-y-labels"><span>{formatMoney(maxRevenue)}</span><span>{formatMoney(maxRevenue / 2)}</span><span>0 Ar</span></div>
                  <svg viewBox="0 0 588 180" role="img" aria-label="Graphique des ventes mensuelles">
                    <defs>
                      <linearGradient id="revenue-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#15d9df" stopOpacity=".28" /><stop offset="100%" stopColor="#15d9df" stopOpacity="0" /></linearGradient>
                    </defs>
                    {[32, 94, 156].map((y) => <line key={y} x1="14" x2="574" y1={y} y2={y} className="admin-chart-gridline" />)}
                    <polygon points={`14,156 ${chartPoints} 574,156`} fill="url(#revenue-area)" />
                    <polyline points={chartPoints} className="admin-chart-line" />
                    {monthlyStats.map((month, index) => {
                      const x = 14 + index * 112;
                      const y = 156 - (month.revenue / maxRevenue) * 124;
                      return <circle key={month.key} cx={x} cy={y} r="4" className="admin-chart-point"><title>{month.label}: {formatMoney(month.revenue)}</title></circle>;
                    })}
                  </svg>
                  <div className="admin-chart-x-labels">{monthlyStats.map((month) => <span key={month.key}>{month.label}</span>)}</div>
                </div>
                <div className="admin-order-bars">
                  <h3>Commandes</h3>
                  <div className="admin-bars">
                    {monthlyStats.map((month) => (
                      <div className="admin-bar-column" key={month.key} title={`${month.orders} commande(s) en ${month.label}`}>
                        <span style={{ height: `${Math.max((month.orders / Math.max(...monthlyStats.map((item) => item.orders), 1)) * 100, 4)}%` }} />
                        <small>{month.label.slice(0, 1)}</small>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>

            <article className="admin-panel-card admin-month-panel">
              <div className="admin-panel-heading">
                <div><h2>Répartition des ventes</h2><p>Par mois · période affichée</p></div>
              </div>
              <div className="admin-donut-wrap">
                <div className="admin-donut" style={{ background: donutBackground }}><div><strong>{formatMoney(monthRevenueTotal)}</strong><span>6 mois</span></div></div>
              </div>
              <div className="admin-month-legend">
                {donutSegments.map((month) => (
                  <span key={month.key}><i style={{ background: month.color }} />{month.label}<strong>{formatMoney(month.revenue)}</strong></span>
                ))}
              </div>
            </article>
          </section>

          <section className="admin-lower-grid">
            <article className="admin-panel-card admin-products-panel" id="products">
              <div className="admin-panel-heading">
                <div><h2>Articles commandés</h2><p>Produits issus de l’historique des achats</p></div>
                <span className="admin-count-badge">{productStats.length} articles</span>
              </div>
              {productStats.length ? (
                <div className="admin-product-grid">
                  {visibleProducts.map((product) => (
                    <Link
                      className="admin-product-card"
                      key={product.name}
                      to={`/shop?q=${encodeURIComponent(product.name)}`}
                      title={`Rechercher ${product.name} dans la boutique`}
                    >
                      <span className="admin-product-media">
                        <span className="admin-product-placeholder"><FaBoxOpen /></span>
                        {product.image && (
                          <img
                            src={product.image}
                            alt={product.name}
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.dataset.imageFailed = "true";
                            }}
                          />
                        )}
                      </span>
                      <strong>{product.name}</strong>
                      <span>{product.count} achat{product.count > 1 ? "s" : ""}</span>
                      <span className="admin-product-action">Voir dans la boutique <FaArrowRight /></span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="admin-empty-state"><FaBoxOpen /><p>Aucun article acheté pour le moment.</p></div>
              )}
              {productPageCount > 1 && (
                <div className="admin-pagination" aria-label="Pagination des articles">
                  <button
                    type="button"
                    aria-label="Articles précédents"
                    onClick={() => setProductPage((page) => Math.max(0, page - 1))}
                    disabled={safeProductPage === 0}
                  >
                    <FaChevronLeft />
                  </button>
                  <span>Page {safeProductPage + 1} sur {productPageCount}</span>
                  <button
                    type="button"
                    aria-label="Articles suivants"
                    onClick={() =>
                      setProductPage((page) => Math.min(productPageCount - 1, page + 1))
                    }
                    disabled={safeProductPage >= productPageCount - 1}
                  >
                    <FaChevronRight />
                  </button>
                </div>
              )}
            </article>

            <article className="admin-panel-card admin-recent-panel" id="orders">
              <div className="admin-panel-heading">
                <div><h2>Commandes</h2><p>Tous les achats reçus, du plus récent au plus ancien</p></div>
                <span className="admin-count-badge">{stats.purchases} total</span>
              </div>
              {recentOrders.length ? (
                <div className="admin-recent-list">
                  {visibleOrders.map((purchase) => (
                    <div className="admin-recent-row" key={purchase.id}>
                      <span className="admin-order-icon"><FaShoppingBag /></span>
                      <span className="admin-recent-customer">
                        <strong>{purchase.client || purchase.phone || "Inconnu"}</strong>
                        <small>Commande : {purchase.reference}</small>
                        <small>MVola : {purchase.transaction_reference || "Référence non fournie"}</small>
                        <small className={`admin-payment-status ${purchase.payment_status === "verified" ? "is-verified" : ""} ${purchase.payment_status === "rejected" ? "is-rejected" : ""}`}>
                          {purchase.payment_status === "verified"
                            ? "Paiement validé"
                            : purchase.payment_status === "refunded"
                              ? "Remboursement effectué"
                            : purchase.payment_status === "rejected"
                              ? "Achat refusé : montant différent"
                              : "En attente de vérification"}
                        </small>
                        <small className="admin-order-status">
                          Livraison : {orderStatusLabels[purchase.order_status] || "En attente de paiement"}
                        </small>
                      </span>
                      <span className="admin-recent-date">{formatDate(purchase.created_at)}</span>
                      <strong className="admin-recent-total">{formatMoney(purchase.total)}</strong>
                      {purchase.payment_status === "verified" || purchase.payment_status === "refunded" ? (
                        <span className="admin-verified-mark" title={purchase.payment_status === "refunded" ? "Remboursement effectué" : "Paiement validé"} aria-label={purchase.payment_status === "refunded" ? "Remboursement effectué" : "Paiement validé"}><FaCheck /></span>
                      ) : purchase.payment_status === "rejected" ? (
                        <span className="admin-rejected-mark" title="Paiement différent détecté" aria-label="Paiement différent détecté"><FaExclamationTriangle /></span>
                      ) : purchase.order_status !== "awaiting_payment" ? (
                        <span className="admin-rejected-mark" title="Paiement à traiter manuellement : commande annulée" aria-label="Paiement à traiter manuellement"><FaExclamationTriangle /></span>
                      ) : (
                        <button
                          type="button"
                          className="admin-verify-button"
                          disabled={Boolean(pendingAction) || !purchase.transaction_reference}
                          onClick={() => handleVerifyPayment(purchase)}
                          aria-label={`Marquer le paiement de la commande ${purchase.reference} comme vérifié`}
                          title={purchase.transaction_reference ? "Confirmer après vérification réelle du transfert MVola" : "Référence MVola manquante"}
                        >
                          {pendingAction === `payment-${purchase.id}` ? <FaSyncAlt className="is-spinning" /> : <FaCheck />}
                        </button>
                      )}
                      {(orderStatusChoices[purchase.order_status] || []).length > 0 && (
                        <select
                          className="admin-order-status-select"
                          aria-label={`Modifier le statut de la commande ${purchase.reference}`}
                          value=""
                          disabled={Boolean(pendingAction)}
                          onChange={(event) => {
                            if (event.target.value) {
                              handleUpdateOrderStatus(purchase, event.target.value);
                            }
                          }}
                        >
                          <option value="">Statut…</option>
                          {orderStatusChoices[purchase.order_status].map((status) => (
                            <option key={status} value={status}>{orderStatusLabels[status]}</option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        className="admin-icon-danger"
                        disabled={Boolean(pendingAction)}
                        onClick={() => handleDeleteOrder(purchase)}
                        aria-label={`Supprimer la commande ${purchase.reference}`}
                        title="Supprimer la commande"
                      >
                        {pendingAction === `order-${purchase.id}` ? <FaSyncAlt className="is-spinning" /> : <FaTrash />}
                      </button>
                    </div>
                  ))}
                  {orderPageCount > 1 && (
                    <div className="admin-pagination" aria-label="Pagination des commandes">
                      <button
                        type="button"
                        aria-label="Page précédente"
                        onClick={() => setOrderPage((page) => Math.max(0, page - 1))}
                        disabled={safeOrderPage === 0}
                      >
                        <FaChevronLeft />
                      </button>
                      <span>Page {safeOrderPage + 1} sur {orderPageCount}</span>
                      <button
                        type="button"
                        aria-label="Page suivante"
                        onClick={() =>
                          setOrderPage((page) => Math.min(orderPageCount - 1, page + 1))
                        }
                        disabled={safeOrderPage >= orderPageCount - 1}
                      >
                        <FaChevronRight />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="admin-empty-state"><FaShoppingBag /><p>Aucune commande enregistrée.</p></div>
              )}
            </article>
          </section>

          <section className="admin-panel-card admin-customers-panel" id="customers">
            <div className="admin-panel-heading">
              <div><h2>Clients</h2><p>Comptes créés et gestion des accès</p></div>
              <span className="admin-count-badge">{users.length} clients</span>
            </div>
            {users.length ? (
              <div className="admin-customer-list">
                <div className="admin-customer-row admin-customer-head"><span>Client</span><span>Identifiant</span><span>Inscription</span><span>Action</span></div>
                {users.map((user) => (
                  <div className="admin-customer-row" key={`${user.id}-${user.phone}`}>
                    <strong><span className="admin-customer-avatar">{user.phone.slice(0, 1).toUpperCase()}</span>{user.phone}</strong>
                    <span>#{user.id}</span>
                    <span>{formatDate(user.createdAt)}</span>
                    <button
                      type="button"
                      className="admin-icon-danger"
                      disabled={Boolean(pendingAction)}
                      onClick={() => handleDeleteUser(user)}
                      aria-label={`Supprimer le compte de ${user.phone}`}
                      title={pendingAction === `user-${user.id}` ? "Suppression…" : "Supprimer le compte"}
                    >
                      {pendingAction === `user-${user.id}` ? <FaSyncAlt className="is-spinning" /> : <FaTrash />}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="admin-empty-state"><FaUsers /><p>Aucun client enregistré pour le moment.</p></div>
            )}
          </section>

          <footer className="admin-footer">Shopix Admin <span>·</span> Données fournies par votre boutique <FaArrowRight /></footer>
        </div>
      </div>
    </main>
  );
};

export default Admin;
