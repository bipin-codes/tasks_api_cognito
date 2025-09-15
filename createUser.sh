#!/bin/bash

set -e

# Create user with temporary password
aws cognito-idp admin-create-user \
  --user-pool-id "$USER_POOL_ID" \
  --username "$COGNITO_USERNAME" \
  --temporary-password "$COGNITO_TEMP_PASSWORD" \
  --user-attributes Name=email,Value="$COGNITO_USERNAME" \
  --message-action SUPPRESS

echo "User created with temporary password."

# Set user password to permanent
aws cognito-idp admin-set-user-password \
  --user-pool-id "$USER_POOL_ID" \
  --username "$COGNITO_USERNAME" \
  --password "$COGNITO_NEW_PASSWORD" \
  --permanent

echo "User password set to permanent."