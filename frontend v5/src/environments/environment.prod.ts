export const environment = {
  production: true,

  apiBaseUrl: 'http://localhost:8080/api',

  keycloak: {
    issuer: 'http://localhost:8090/realms/ecommerce-realm',
    clientId: 'ecommerce-client',
    redirectUri: 'http://localhost:4200/callback',
    postLogoutRedirectUri: 'http://localhost:4200/login',
    scope: 'openid profile email',
  },
};
