#!/bin/bash

set -e


aws cognito-idp initiate-auth \
  --client-id "$USER_POOL_CLIENT_ID" \
  --auth-flow USER_PASSWORD_AUTH \
  --auth-parameters USERNAME="$COGNITO_USERNAME",PASSWORD="$COGNITO_NEW_PASSWORD"

echo "Token fetched."