export const environment = {
  production: false,

  // All business API calls go through the gateway.
  apiBaseUrl: 'http://localhost:8080/api',

  keycloak: {
    issuer: 'http://localhost:8090/realms/ecommerce-realm',
    clientId: 'ecommerce-client',
    // Must be a registered "Valid Redirect URI" on the Keycloak client.
    redirectUri: 'http://localhost:4200/callback',
    postLogoutRedirectUri: 'http://localhost:4200/login',
    scope: 'openid profile email',
  },
};
