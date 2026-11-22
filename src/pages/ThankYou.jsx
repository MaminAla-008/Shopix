import { Link, useLocation } from "react-router-dom";
import "../styles/pages.scss";
import { formatAriary } from "../utils/currency";

const ThankYou = () => {
  const { state } = useLocation();
  const order = state?.order;

  return (
    <section className="page thank-you-page">
      <div className="thank-you-card">
        <span className="eyebrow">Commande enregistrée</span>
        <h1>Merci pour votre achat !</h1>
        <p>
          Votre commande est enregistrée. Le paiement est validé automatiquement
          dès que le transfert reçu correspond à la référence et au montant.
        </p>
        {order && (
          <div className="thank-you-order-details">
            <p>Montant transféré : <strong>{formatAriary(order.total)}</strong></p>
            <p>À : <strong>Rivo Zofiononana · 0388323059</strong></p>
            <p>Référence de commande : <strong>{order.reference}</strong></p>
            <p>Référence réelle MVola : <strong>{order.transactionReference}</strong></p>
            <p className="thank-you-payment-status">
              Statut : {order.paymentStatus === "verified"
                ? "paiement validé"
                : order.paymentStatus === "refunded"
                  ? "remboursement effectué"
                : order.paymentStatus === "rejected"
                  ? "achat refusé, paiement différent détecté"
                  : order.paymentStatus === "review"
                    ? "paiement reçu après expiration, vérification manuelle requise"
                  : "en attente de réception du transfert"}
            </p>
            {order.orderStatus === "awaiting_payment" && (
              <p>
                Les articles sont réservés pendant 15 minutes. Sans paiement vérifié
                avant ce délai, la commande sera automatiquement annulée.
              </p>
            )}
          </div>
        )}
        <div className="thank-you-actions">
          <Link to="/" className="primary-btn">Retour à l’accueil</Link>
          <Link to="/shop" className="secondary-btn">Continuer les achats</Link>
        </div>
      </div>
    </section>
  );
};

export default ThankYou;
