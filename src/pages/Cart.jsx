import { useState } from "react";
import { Link } from "react-router-dom";
import { formatAriary, parseAmount } from "../utils/currency";
import "../styles/pages.scss";
import "../styles/Cart.scss";

const Cart = ({
  cart,
  account,
  onRemove,
  onCheckout,
  message,
  clearMessage,
}) => {
  const [showMvola, setShowMvola] = useState(false);
  const [transactionReference, setTransactionReference] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [paymentSubmitted, setPaymentSubmitted] = useState(false);

  const subtotal = cart.reduce((sum, item) => {
    return sum + parseAmount(item.price);
  }, 0);

  const shipping = subtotal > 0 ? 9.99 : 0;
  const total = subtotal + shipping;

  const mvolaNumber = import.meta.env.VITE_MVOLA_NUMBER || "0388323059";
  const mvolaName = import.meta.env.VITE_MVOLA_NAME || "Rivo Zofiononana";

  const handleMvolaSubmit = async (event) => {
    event.preventDefault();
    setPaymentError("");

    if (!account) {
      setPaymentError(
        "Connectez-vous à votre compte avant de continuer."
      );
      return;
    }

    if (cart.length === 0) {
      setPaymentError("Votre panier est vide.");
      return;
    }

    if (!mvolaNumber.trim()) {
      setPaymentError(
        "Le numéro MVola du vendeur n'est pas encore configuré."
      );
      return;
    }

    const reference = transactionReference.trim();

    if (reference.length < 4) {
      setPaymentError(
        "Veuillez saisir une référence de transaction valide."
      );
      return;
    }

    try {
      const order = await onCheckout({
        paymentMethod: "MVola",
        transactionReference: reference,
        total,
      });

      setTransactionReference(order.transactionReference);
      setPaymentSubmitted(true);
    } catch (error) {
      setPaymentError(
        error?.message ||
          "Impossible d'envoyer les informations du paiement."
      );
    }
  };

  return (
    <section className="page cart-page">
      <div className="page-header">
        <span className="eyebrow">SHOPIX / PANIER</span>

        <h1>
          Votre <span>commande</span>
        </h1>

        <p>
          {account
            ? `Compte connecté : ${account.phone}`
            : "Connectez-vous pour finaliser votre achat."}
        </p>
      </div>

      {cart.length === 0 ? (
        <div className="empty-cart">
          <p>Votre panier est vide.</p>
          <Link to="/shop">Retourner à la boutique</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {cart.map((item) => (
              <div
                className="cart-item"
                key={item.id + item.addedAt}
              >
                <img src={item.image} alt={item.name} />

                <div>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <strong>{formatAriary(item.price)}</strong>
                </div>

                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                >
                  Retirer
                </button>
              </div>
            ))}
          </div>

          <aside className="cart-summary">
            <div className="summary-badges">
              <span>⚡ Livraison</span>
              <span>🔐 Vérification automatique du paiement</span>
            </div>

            <h2>Résumé de la commande</h2>

            <div className="summary-lines">
              <span>Sous-total</span>
              <strong>{formatAriary(subtotal)}</strong>
            </div>

            <div className="summary-lines">
              <span>Livraison</span>
              <strong>{formatAriary(shipping)}</strong>
            </div>

            <div className="summary-lines total-line">
              <span>Total</span>
              <strong>{formatAriary(total)}</strong>
            </div>

            <p className="summary-note">
              Votre paiement est accepté automatiquement si la référence reçue
              et le montant correspondent exactement à votre commande.
            </p>

            {!showMvola && !paymentSubmitted && (
              <button
                type="button"
                className="mvola-open-button"
                onClick={() => {
                  setShowMvola(true);
                  setPaymentError("");
                }}
              >
                <span className="mvola-icon">M</span>
                Payer avec MVola
              </button>
            )}

            {showMvola && !paymentSubmitted && (
              <div className="mvola-payment">
                <div className="mvola-heading">
                  <div className="mvola-icon">M</div>

                  <div>
                    <h3>Paiement MVola</h3>
                    <p>Transfert mobile money</p>
                  </div>
                </div>

                <div className="mvola-amount">
                  <span>Montant à transférer</span>
                  <strong>{formatAriary(total)}</strong>
                </div>

                <div className="mvola-recipient">
                  <span>Nom du bénéficiaire</span>
                  <strong>{mvolaName}</strong>
                  <span>Numéro MVola du vendeur</span>

                  {mvolaNumber ? (
                    <strong>{mvolaNumber}</strong>
                  ) : (
                    <strong className="mvola-not-configured">
                      Numéro non configuré
                    </strong>
                  )}
                </div>

                <div className="mvola-instructions">
                  <h4>Comment payer ?</h4>

                  <ol>
                    <li>
                      Ouvrez MVola sur votre téléphone.
                    </li>
                    <li>Transférez le montant affiché vers {mvolaNumber} ({mvolaName}).</li>
                    <li>
                      Vérifiez le montant avant de confirmer.
                    </li>
                    <li>
                      Revenez ici après avoir effectué le transfert.
                    </li>
                  </ol>
                </div>

                <form onSubmit={handleMvolaSubmit}>
                  <label htmlFor="transaction-reference">
                    Référence de transaction
                  </label>

                  <input
                    id="transaction-reference"
                    type="text"
                    value={transactionReference}
                    onChange={(event) =>
                      setTransactionReference(event.target.value)
                    }
                    placeholder="Ex. référence du transfert"
                    autoComplete="off"
                    required
                  />

                  <p className="mvola-warning">
                    Saisissez exactement la référence indiquée sur le reçu MVola après
                    le transfert. La référence et le montant seront comparés
                    automatiquement au transfert reçu.
                  </p>

                  {paymentError && (
                    <p className="mvola-error" role="alert">
                      {paymentError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="mvola-submit-button"
                  >
                    Envoyer la référence
                  </button>

                  <button
                    type="button"
                    className="mvola-cancel-button"
                    onClick={() => {
                      setShowMvola(false);
                      setPaymentError("");
                    }}
                  >
                    Retour au panier
                  </button>
                </form>
              </div>
            )}

            {paymentSubmitted && (
              <div className="mvola-pending">
                <div className="mvola-pending-icon">✓</div>

                <h3>Référence envoyée</h3>

                <p>
                  Votre demande a été transmise. La commande sera acceptée
                  automatiquement si le transfert reçu correspond à la référence
                  et au montant saisis.
                </p>

                <span>
                  Référence de transaction MVola : {transactionReference}
                </span>
              </div>
            )}
          </aside>
        </div>
      )}

      {message && (
        <div className="checkout-success">
          <strong>Information</strong>
          <p>{message}</p>

          {clearMessage && (
            <button type="button" onClick={clearMessage}>
              Fermer
            </button>
          )}
        </div>
      )}
    </section>
  );
};

export default Cart;