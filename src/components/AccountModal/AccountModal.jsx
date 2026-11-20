import { useEffect, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import {
  confirmPasswordReset,
  loginUser,
  loginWithGoogle,
  registerUser,
  requestPasswordReset,
} from "../../services/api";
import "./AccountModal.scss";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const AccountModal = ({ isOpen, onClose, onSuccess }) => {
  const [mode, setMode] = useState("login");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [resetRequested, setResetRequested] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setMode("login");
      setPhone("");
      setPassword("");
      setResetCode("");
      setResetPassword("");
      setResetRequested(false);
      setError("");
      setNotice("");
      return;
    }

    let savedAccount = null;
    try {
      savedAccount = JSON.parse(window.localStorage.getItem("shopio-account") || "null");
    } catch {
      window.localStorage.removeItem("shopio-account");
    }

    setMode("login");
    setPhone(savedAccount?.phone || "");
    setPassword("");
    setResetCode("");
    setResetPassword("");
    setResetRequested(false);
    setError("");
    setNotice("");
  }, [isOpen]);

  if (!isOpen) return null;

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
    setResetCode("");
    setResetPassword("");
    setResetRequested(false);
  };

  const completeAuthentication = (response, fallbackIdentifier, provider) => {
    const nextAccount = {
      phone: response.user?.username || fallbackIdentifier,
      ...(response.user?.email ? { email: response.user.email } : {}),
      backendId: response.user?.id,
      token: response.token,
      provider,
    };

    window.localStorage.setItem("shopio-account", JSON.stringify(nextAccount));
    onSuccess?.(nextAccount);
  };

  const handleResendCode = async () => {
    setIsSubmitting(true);
    setError("");
    setNotice("");
    try {
      const response = await requestPasswordReset(phone.trim());
      setResetCode("");
      setResetPassword("");
      setNotice(response.message);
    } catch (err) {
      setError(err.message || "Impossible d’envoyer le code SMS.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    if (!credentialResponse.credential) {
      setError("Google n’a pas retourné de jeton de connexion.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    setNotice("");
    try {
      const response = await loginWithGoogle(credentialResponse.credential);
      completeAuthentication(response, "", "google");
    } catch (err) {
      setError(err.message || "La connexion Google a échoué.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!phone.trim()) {
      setError("Veuillez saisir votre numéro de téléphone.");
      return;
    }

    if (mode === "forgot" && resetRequested && resetPassword.trim().length < 8) {
      setError("Le nouveau mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    if (mode !== "forgot" && !password.trim()) {
      setError("Veuillez saisir votre mot de passe.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === "forgot" && !resetRequested) {
        const response = await requestPasswordReset(phone.trim());
        setResetRequested(true);
        setNotice(response.message);
        return;
      }

      if (mode === "forgot") {
        const response = await confirmPasswordReset({
          phone: phone.trim(),
          code: resetCode.trim(),
          newPassword: resetPassword,
        });
        setMode("login");
        setPassword("");
        setResetCode("");
        setResetPassword("");
        setResetRequested(false);
        setNotice(response.message);
        return;
      }

      if (mode === "login") {
        const response = await loginUser({
          identifier: phone.trim(),
          password: password.trim(),
        });
        completeAuthentication(response, phone.trim(), "phone");
        return;
      }

      const response = await registerUser({
        phone: phone.trim(),
        password: password.trim(),
      });
      completeAuthentication(response, phone.trim(), "phone");
    } catch (err) {
      setError(err.message || "Une erreur est survenue.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="account-modal-backdrop" onClick={onClose}>
      <div className="account-modal" onClick={(event) => event.stopPropagation()}>
        {mode !== "forgot" && (
          <div className="modal-toggle">
            <button type="button" className={mode === "create" ? "active" : ""} onClick={() => changeMode("create")}>
              Créer un compte
            </button>
            <button type="button" className={mode === "login" ? "active" : ""} onClick={() => changeMode("login")}>
              Se connecter
            </button>
          </div>
        )}

        <h3>
          {mode === "create"
            ? "Créer un compte"
            : mode === "forgot"
              ? "Réinitialiser le mot de passe"
              : "Connexion"}
        </h3>
        <p>
          {mode === "create"
            ? "Créez votre compte avec votre numéro de téléphone."
            : mode === "forgot"
              ? "Recevez un code de vérification par SMS sur le numéro lié à votre compte."
              : "Connectez-vous avec votre téléphone et votre mot de passe, ou avec Google."}
        </p>

        <form onSubmit={handleSubmit}>
          <input
            type="tel"
            placeholder="Votre numéro de téléphone"
            aria-label="Votre numéro de téléphone"
            autoComplete="tel"
            required
            readOnly={mode === "forgot" && resetRequested}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />

          {mode === "forgot" ? (
            resetRequested && (
              <>
                <input
                  type="text"
                  placeholder="Code reçu par SMS"
                  aria-label="Code reçu par SMS"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  required
                  value={resetCode}
                  onChange={(event) => setResetCode(event.target.value)}
                />
                <input
                  type="password"
                  placeholder="Nouveau mot de passe (8 caractères minimum)"
                  aria-label="Nouveau mot de passe"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={resetPassword}
                  onChange={(event) => setResetPassword(event.target.value)}
                />
              </>
            )
          ) : (
            <input
              type="password"
              placeholder={mode === "create" ? "Créer un mot de passe" : "Votre mot de passe"}
              aria-label={mode === "create" ? "Créer un mot de passe" : "Votre mot de passe"}
              autoComplete={mode === "create" ? "new-password" : "current-password"}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}

          {error && <span className="error-text" role="alert">{error}</span>}
          {notice && <span className="notice-text" role="status">{notice}</span>}

          <div className="modal-actions">
            <button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Traitement..."
                : mode === "forgot"
                  ? resetRequested
                    ? "Changer le mot de passe"
                    : "Envoyer le code SMS"
                  : mode === "create"
                    ? "Créer mon compte"
                    : "Se connecter"}
            </button>
            <button type="button" className="secondary" onClick={onClose}>
              Annuler
            </button>
          </div>
        </form>

        {mode === "login" && (
          <button type="button" className="forgot-password-link" onClick={() => changeMode("forgot")}>
            Mot de passe oublié ?
          </button>
        )}

        {mode !== "forgot" && (
          <div className="google-auth">
            <span>ou</span>
            {GOOGLE_CLIENT_ID ? (
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError("La connexion Google a échoué.")}
                useOneTap={false}
                text="continue_with"
                shape="pill"
                width="270"
              />
            ) : (
              <span className="google-auth-unavailable">
                La connexion Google nécessite la configuration du site.
              </span>
            )}
          </div>
        )}

        {mode === "forgot" && resetRequested && (
          <button
            type="button"
            className="forgot-password-link"
            onClick={handleResendCode}
            disabled={isSubmitting}
          >
            Renvoyer le code SMS
          </button>
        )}
      </div>
    </div>
  );
};

export default AccountModal;
