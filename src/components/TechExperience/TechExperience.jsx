import { Link } from "react-router-dom";
import "./TechExperience.scss";
import TechBackground from "./TechBackground";

const TechExperience = ({ categories }) => {
  return (
    <section className="tech-experience">

      <TechBackground />

      {/* =========================
          CONTENU
      ========================= */}
      <div className="tech-experience-content">

        <div className="tech-experience-heading">
          <span className="tech-eyebrow">
            CATÉGORIES PRINCIPALES
          </span>

          <h2>
            Explorez nos <strong>univers</strong>
          </h2>

          <p>
            Accédez rapidement aux téléphones, casques et écouteurs
            depuis une présentation claire et professionnelle.
          </p>
        </div>

        {/* =========================
            PRODUITS
        ========================= */}
        <div className="tech-products">

          {/* TELEPHONE */}
          <Link
            to={categories[0].href}
            className="tech-product"
          >
            <img
              src={categories[0].image}
              alt={categories[0].title}
            />

            <div className="tech-product-content">
              <span>EXPLORER L'UNIVERS</span>
              <h3>{categories[0].title}</h3>
              <p>{categories[0].text}</p>
            </div>

            <div className="tech-arrow">→</div>
          </Link>

          {/* CASQUE */}
          <Link
            to={categories[1].href}
            className="tech-product"
          >
            <img
              src={categories[1].image}
              alt={categories[1].title}
            />

            <div className="tech-product-content">
              <span>EXPLORER L'UNIVERS</span>
              <h3>{categories[1].title}</h3>
              <p>{categories[1].text}</p>
            </div>

            <div className="tech-arrow">→</div>
          </Link>

          {/* ECOUTEURS */}
          <Link
            to={categories[2].href}
            className="tech-product"
          >
            <img
              src={categories[2].image}
              alt={categories[2].title}
            />

            <div className="tech-product-content">
              <span>EXPLORER L'UNIVERS</span>
              <h3>{categories[2].title}</h3>
              <p>{categories[2].text}</p>
            </div>

            <div className="tech-arrow">→</div>
          </Link>

        </div>

        {/* =========================
            INDICATEURS
        ========================= */}
        <div className="tech-indicators">
          <span className="active"></span>
          <span></span>
          <span></span>
        </div>

      </div>
    </section>
  );
};

export default TechExperience;