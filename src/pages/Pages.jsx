import {
  FaBoxOpen,
  FaHeadset,
  FaMobileAlt,
  FaQuestionCircle,
  FaShieldAlt,
  FaStore,
  FaTruck,
  FaUndo,
} from "react-icons/fa";
import { Link } from "react-router-dom";
import "../styles/pages.scss";
import "../styles/info.scss";
import "../components/TechExperience/TechExperience.scss";
import TechBackground from "../components/TechExperience/TechBackground";

const infoSections = [
  {
    id: "about",
    number: "01",
    title: "À propos de Shopix",
    icon: FaStore,
    description:
      "Shopix est une boutique en ligne dédiée aux produits technologiques et accessoires.",
    items: [
      "Notre mission : vous aider à trouver facilement des produits adaptés à vos besoins.",
      "Nos valeurs : qualité, confiance et satisfaction client.",
      "Nos catégories : téléphones, casques et écouteurs.",
    ],
    link: { to: "/shop", label: "Découvrir la boutique" },
  },
  {
    id: "delivery",
    number: "02",
    title: "Livraison",
    icon: FaTruck,
    description:
      "Les modalités de livraison sont communiquées au moment de la commande.",
    items: [
      "Zones desservies et délais : à confirmer avec Shopix avant la commande.",
      "Le panier affiche actuellement des frais de livraison de 9,99 $ par commande.",
      "À la réception, vérifiez votre colis et signalez rapidement tout problème.",
      "En cas de retard, contactez le service client avec votre référence de commande.",
    ],
  },
  {
    id: "payment",
    number: "03",
    title: "Modes de paiement",
    icon: FaMobileAlt,
    description:
      "Le panier propose le paiement par transfert MVola. Le transfert doit être vérifié avant validation du paiement.",
    items: [
      "Bénéficiaire MVola : Rivo Zofiononana.",
      "Numéro MVola : 0388323059.",
      "Suivez les instructions affichées dans le panier et indiquez la référence du transfert.",
      "La référence seule ne confirme pas la réception : le vendeur doit vérifier le transfert.",
    ],
    link: { to: "/cart", label: "Voir le paiement dans le panier" },
  },
  {
    id: "returns",
    number: "04",
    title: "Retours et remboursements",
    icon: FaUndo,
    description:
      "Les délais et conditions officiels de retour et de remboursement restent à confirmer auprès de Shopix.",
    items: [
      "Avant de renvoyer un article, contactez le service client et indiquez votre référence de commande.",
      "Décrivez le problème et joignez des photos si le produit est endommagé ou incorrect.",
      "N’expédiez pas un produit avant d’avoir reçu les instructions de retour.",
      "Les conditions de remboursement seront confirmées après examen de la demande.",
    ],
  },
  {
    id: "warranty",
    number: "05",
    title: "Garantie des produits",
    icon: FaShieldAlt,
    description:
      "La durée et la couverture peuvent dépendre du produit ; elles doivent être confirmées avant l’achat.",
    items: [
      "Vérifiez la garantie applicable auprès de Shopix pour le produit concerné.",
      "En cas de défaut, conservez votre preuve d’achat et contactez le service client.",
      "La réparation, le remplacement et les exclusions sont à confirmer selon le produit.",
    ],
  },
  {
    id: "orders",
    number: "06",
    title: "Commandes et suivi",
    icon: FaBoxOpen,
    description:
      "Ajoutez les articles au panier, connectez-vous, puis suivez les étapes de commande et de paiement.",
    items: [
      "Après l’envoi de la commande, conservez sa référence.",
      "Consultez vos achats précédents dans votre espace « Mes commandes ».",
      "Le paiement MVola reste à vérifier par le vendeur avant d’être considéré comme reçu.",
      "Si vous ne recevez pas de confirmation, contactez Shopix avec votre référence.",
    ],
    link: { to: "/account/orders", label: "Consulter mes commandes" },
  },
  {
    id: "faq",
    number: "07",
    title: "Questions fréquentes",
    icon: FaQuestionCircle,
    description: "Quelques repères pour utiliser la boutique.",
    items: [
      "Comment acheter ? Choisissez un produit, ajoutez-le au panier et suivez les instructions.",
      "Comment payer ? Effectuez le transfert MVola aux coordonnées indiquées dans le panier.",
      "Mon paiement est-il validé ? Il l’est uniquement après vérification du transfert par le vendeur.",
      "Quels sont les délais ou les conditions de retour ? Contactez Shopix pour les confirmer.",
    ],
    link: { to: "/shop", label: "Choisir un produit" },
  },
  {
    id: "contact",
    number: "08",
    title: "Contact et assistance",
    icon: FaHeadset,
    description:
      "Les coordonnées du service client et ses horaires doivent encore être renseignés par Shopix.",
    items: [
      "Téléphone, WhatsApp, e-mail et horaires du support : à préciser.",
      "Pour une question sur un achat, préparez la référence de votre commande.",
      "Le numéro 0388323059 est indiqué comme numéro de paiement MVola ; il n’est pas confirmé comme contact du support.",
    ],
    link: { to: "/account/orders", label: "Retrouver une référence de commande" },
  },
];

const Pages = () => (
  <main className="page info-page">
    <TechBackground />
    <header className="pages-intro">
      <span className="eyebrow">SHOPIX · CENTRE D’AIDE</span>
      <h1>Centre d’informations Shopix</h1>
      <p>
        Retrouvez les informations utiles sur la boutique, les commandes et le
        paiement. Les modalités encore à confirmer sont signalées clairement.
      </p>
    </header>

    <nav className="info-contents" aria-label="Sommaire des informations">
      {infoSections.map((section) => (
        <a key={section.id} href={`#${section.id}`}>
          <span>{section.number}</span>
          {section.title}
        </a>
      ))}
    </nav>

    <div className="info-grid">
      {infoSections.map((section) => {
        const Icon = section.icon;

        return (
          <section
            className="info-card"
            id={section.id}
            key={section.id}
            aria-labelledby={`${section.id}-title`}
          >
            <div className="info-card-heading">
              <span className="info-card-number">{section.number}</span>
              <span className="info-card-icon" aria-hidden="true">
                <Icon />
              </span>
            </div>
            <h2 id={`${section.id}-title`}>{section.title}</h2>
            <p className="info-card-description">{section.description}</p>
            <ul>
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {section.link && (
              <Link to={section.link.to}>{section.link.label}</Link>
            )}
          </section>
        );
      })}
    </div>

    <footer className="info-footer">
      <span className="info-card-icon" aria-hidden="true">
        <FaHeadset />
      </span>
      <div>
        <h2>Besoin d’aide ?</h2>
        <p>
          Les coordonnées du service client restent à renseigner. Pour vos
          achats, retrouvez votre référence dans la rubrique Mes commandes.
        </p>
      </div>
      <Link to="/account/orders">Mes commandes</Link>
    </footer>
  </main>
);

export default Pages;
