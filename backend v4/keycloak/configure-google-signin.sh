#!/usr/bin/env bash
# Configures Google Sign-In on the existing ecommerce-realm Keycloak instance.
#
# This project's Keycloak (see backend/docker-compose.yml) runs in `start-dev`
# mode with no realm-import volume — the realm is created and configured by
# hand today. This script is the versioned equivalent of those same clicks,
# run against an already-running realm via kcadm (Keycloak's bundled admin
# CLI), rather than a startup --import-realm (which only applies to a realm
# that doesn't exist yet).
#
# Prerequisites:
#   1. A Google OAuth 2.0 Client ID/Secret (Google Cloud Console > APIs &
#      Services > Credentials > Create OAuth client ID > Web application).
#      Authorized redirect URI to register there:
#        http://localhost:8090/realms/ecommerce-realm/broker/google/endpoint
#   2. google-identity-provider.json in this same directory, with
#      REPLACE_WITH_GOOGLE_OAUTH_CLIENT_ID / _SECRET filled in.
#
# Usage (from the machine running docker compose, with the keycloak
# container named "ecommerce-keycloak" per backend/docker-compose.yml):
#   ./configure-google-signin.sh
#
# Safe to re-run: the partialImport uses ifResourceExists=SKIP, and the
# add-roles calls are idempotent (Keycloak simply reports "role already
# added" if it's already there).

set -euo pipefail

REALM="ecommerce-realm"
CLIENT_ID="ecommerce-client"
KEYCLOAK_CONTAINER="ecommerce-keycloak"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "== Logging kcadm into ${REALM}'s master admin account =="
docker exec "$KEYCLOAK_CONTAINER" /opt/keycloak/bin/kcadm.sh config credentials \
  --server http://localhost:8080 \
  --realm master \
  --user "${KEYCLOAK_ADMIN:-admin}" \
  --password "${KEYCLOAK_ADMIN_PASSWORD:?Set KEYCLOAK_ADMIN_PASSWORD before running this script}"

echo "== Importing Google identity provider (partialImport) =="
docker cp "$SCRIPT_DIR/google-identity-provider.json" "$KEYCLOAK_CONTAINER:/tmp/google-identity-provider.json"
docker exec "$KEYCLOAK_CONTAINER" /opt/keycloak/bin/kcadm.sh create partialImport \
  -r "$REALM" \
  -f /tmp/google-identity-provider.json

echo "== Making Google sign-ups inherit the same roles as email/password sign-ups =="
# default-roles-<realm> is the composite role Keycloak automatically grants
# every new user in the realm — including ones created via identity
# brokering (first broker login). Adding USER + client_user here mirrors
# exactly what KeycloakUserService.assignRoles() already does explicitly
# for /register, so Google-first-login users end up with identical
# permissions without any extra code.
docker exec "$KEYCLOAK_CONTAINER" /opt/keycloak/bin/kcadm.sh add-roles \
  -r "$REALM" \
  --rname "default-roles-${REALM}" \
  --rolename USER

docker exec "$KEYCLOAK_CONTAINER" /opt/keycloak/bin/kcadm.sh add-roles \
  -r "$REALM" \
  --rname "default-roles-${REALM}" \
  --cclientid "$CLIENT_ID" \
  --rolename client_user

echo "== Done. Verify in the Admin Console under Identity Providers > google, =="
echo "== and under Realm roles > default-roles-${REALM} > Associated roles.  =="
