import { engine } from '@vialiq/utilities';

export const AUTH_I18N_NAMESPACE = 'platform-auth';

export const AUTH_EN = {
  AUTH: {
    HEADER: {
      DEFAULT_TITLE: 'Sign in to Vialiq',
      TITLE_TENANT: 'Sign in to {{tenantName}}',
    },
    PILL: {
      SUPER_ADMIN: 'Control Plane',
      TENANT_ADMIN: 'Tenant Admin Console',
      EDC: 'Clinical EDC Suite',
      DEFAULT: 'Enterprise Platform',
    },
    IDENTIFIER: {
      LABEL: 'Username, corporate email, or tenant slug',
      PLACEHOLDER: 'e.g. admin@vialiq.local or user@novartis.com',
      CONTINUE: 'Continue',
      HELP_TEXT: 'Direct credentials and federated SSO accounts automatically route to their required authentication challenge upon pressing Tab or Continue.',
    },
    PASSWORD: {
      CHANGE: 'Change',
      LABEL: 'Password',
      PLACEHOLDER: 'Enter your password',
      SIGN_IN: 'Sign in',
      FORGOT: 'Forgot password?',
    },
    SSO: {
      TITLE: 'Single Sign-On (SSO) Detected',
      BADGE: 'Federated Enterprise',
      DESCRIPTION: 'Your organization requires enterprise single sign-on authentication via',
      BUTTON: 'Sign in with {{idpName}} SSO',
      RETURN: 'Return to username entry',
    },
    MFA: {
      TITLE: 'Multi-Factor Authentication',
      DESCRIPTION: 'Enter the 6-digit verification code from your authenticator app.',
      LABEL: 'Verification Code',
      VERIFY: 'Verify & Sign in',
      RESEND: 'Resend code',
    },
    COMPLIANCE: {
      TITLE: 'Regulatory & Compliance Notice',
      NOTICE: 'FDA 21 CFR Part 11 & EU Annex 11 compliant. All system access attempts and authentication events are cryptographically recorded in the immutable audit trail.',
      ENCRYPTED: 'TLS 1.3 256-bit Encrypted',
      IDENTITY_PLANE: 'Global Identity Plane',
    },
    ERRORS: {
      ENTER_IDENTIFIER: 'Please enter an identifier to continue.',
      ENTER_PASSWORD: 'Password is required to authenticate.',
      ENTER_MFA: 'Please enter your 6-digit verification code.',
      INVALID_CREDENTIALS: 'Authentication failed. Please check your credentials and try again.',
      DISCOVERY_FAILED: 'Failed to determine authentication policy for this identifier. Please verify and try again.',
    },
  },
};

export const AUTH_FR = {
  AUTH: {
    HEADER: {
      DEFAULT_TITLE: 'Connexion à Vialiq',
      TITLE_TENANT: 'Connexion à {{tenantName}}',
    },
    PILL: {
      SUPER_ADMIN: 'Plan de Contrôle',
      TENANT_ADMIN: 'Console Admin Locataire',
      EDC: 'Suite Clinique EDC',
      DEFAULT: 'Plateforme Entreprise',
    },
    IDENTIFIER: {
      LABEL: 'Identifiant, e-mail professionnel ou identifiant locataire',
      PLACEHOLDER: 'ex. admin@vialiq.local ou user@novartis.com',
      CONTINUE: 'Continuer',
      HELP_TEXT: 'Les comptes directs et SSO fédérés sont automatiquement dirigés vers leur défi d’authentification en appuyant sur Tab ou Continuer.',
    },
    PASSWORD: {
      CHANGE: 'Modifier',
      LABEL: 'Mot de passe',
      PLACEHOLDER: 'Entrez votre mot de passe',
      SIGN_IN: 'Se connecter',
      FORGOT: 'Mot de passe oublié ?',
    },
    SSO: {
      TITLE: 'Authentification Unique (SSO) Détectée',
      BADGE: 'Entreprise Fédérée',
      DESCRIPTION: 'Votre organisation requiert une authentification unique d’entreprise via',
      BUTTON: 'Se connecter avec {{idpName}} SSO',
      RETURN: 'Retour à la saisie de l’identifiant',
    },
    MFA: {
      TITLE: 'Authentification Multifacteur',
      DESCRIPTION: 'Entrez le code de vérification à 6 chiffres de votre application.',
      LABEL: 'Code de Vérification',
      VERIFY: 'Vérifier et se connecter',
      RESEND: 'Renvoyer le code',
    },
    COMPLIANCE: {
      TITLE: 'Avis Réglementaire & Conformité',
      NOTICE: 'Conforme FDA 21 CFR Part 11 et EU Annex 11. Toutes les tentatives d’accès au système sont enregistrées de façon cryptographique dans le journal d’audit immuable.',
      ENCRYPTED: 'Chiffré TLS 1.3 256 bits',
      IDENTITY_PLANE: 'Plan d’Identité Global',
    },
    ERRORS: {
      ENTER_IDENTIFIER: 'Veuillez saisir un identifiant pour continuer.',
      ENTER_PASSWORD: 'Le mot de passe est obligatoire pour s’authentifier.',
      ENTER_MFA: 'Veuillez saisir votre code de vérification à 6 chiffres.',
      INVALID_CREDENTIALS: 'Échec de l’authentification. Veuillez vérifier vos identifiants et réessayer.',
      DISCOVERY_FAILED: 'Impossible de déterminer la politique d’authentification pour cet identifiant. Veuillez vérifier et réessayer.',
    },
  },
};

/** Pre-register auth translations into the vi18n singleton engine */
export function registerAuthTranslations(): void {
  engine.register(AUTH_I18N_NAMESPACE, 'en', AUTH_EN);
  engine.register(AUTH_I18N_NAMESPACE, 'fr', AUTH_FR);
}

// Auto-register on import
registerAuthTranslations();
