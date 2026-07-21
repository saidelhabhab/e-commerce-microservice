import { Injectable, computed, signal } from '@angular/core';
import { AuthConfig, OAuthService } from 'angular-oauth2-oidc';
import { environment } from '../../../environments/environment';

export interface DecodedIdentity {
  keycloakId: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  roles: string[];
}

const authConfig: AuthConfig = {
  issuer: environment.keycloak.issuer,
  clientId: environment.keycloak.clientId,
  redirectUri: environment.keycloak.redirectUri,
  postLogoutRedirectUri: environment.keycloak.postLogoutRedirectUri,
  responseType: 'code',
  scope: environment.keycloak.scope,
  showDebugInformation: !environment.production,
  requireHttps: false,
  strictDiscoveryDocumentValidation: false,
  useSilentRefresh: false,
  timeoutFactor: 0.75,
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly identitySignal = signal<DecodedIdentity | null>(null);

  readonly identity = computed(() => this.identitySignal());
  readonly isLoggedIn = computed(() => !!this.identitySignal());
  readonly roles = computed(() => this.identitySignal()?.roles ?? []);
  readonly isAdmin = computed(() => this.roles().includes('ADMIN'));

  constructor(private oauth: OAuthService) {
    this.oauth.configure(authConfig);
    this.oauth.setupAutomaticSilentRefresh();
  }

  /** Boots the OAuth library, restoring any existing session. Call once at app start. */
  async init(): Promise<void> {
    this.oauth.setStorage(sessionStorage);

    await this.oauth.loadDiscoveryDocument();
    await this.oauth.tryLoginCodeFlow();

    if (this.oauth.hasValidAccessToken()) {
      this.refreshIdentityFromToken();
    }
  }

  /**
   * Redirects the browser to Keycloak's hosted login page.
   * Pass idpHint (e.g. 'google') to skip Keycloak's own login form and
   * go straight to that identity provider — requires the IdP alias to
   * already be configured on the `ecommerce-realm` realm in Keycloak;
   * this call alone doesn't create or change that configuration.
   */
  login(idpHint?: string): void {
    this.oauth.initCodeFlow(undefined, idpHint ? { kc_idp_hint: idpHint } : undefined);
  }

  logout(): void {
    this.identitySignal.set(null);
    this.oauth.logOut();
  }

  getAccessToken(): string | null {
    return this.oauth.getAccessToken() || null;
  }

  hasValidToken(): boolean {
    return this.oauth.hasValidAccessToken();
  }

  hasRole(role: string): boolean {
    return this.roles().includes(role);
  }

  private refreshIdentityFromToken(): void {
    const accessToken = this.oauth.getAccessToken();

    const claims: any = JSON.parse(
      atob(accessToken.split('.')[1])
    );
  //  console.log('CLAIMS', claims);

    if (!claims) {
      this.identitySignal.set(null);
      return;
    }

    const realmRoles = claims.realm_access?.roles ?? [];
    const clientRoles =
      claims.resource_access?.[environment.keycloak.clientId]?.roles ?? [];

  //  console.log('Realm Roles', realmRoles);
   //  console.log('Client Roles', clientRoles);

    this.identitySignal.set({
      keycloakId: claims.sub,
      email: claims.email,
      firstName: claims.given_name,
      lastName: claims.family_name,
      roles: [...realmRoles, ...clientRoles],
    });

    //  console.log('Identity', this.identitySignal());
   // console.log('Is Admin', this.isAdmin());
  }
}
