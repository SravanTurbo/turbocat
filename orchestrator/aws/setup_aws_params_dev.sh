#!/bin/bash

# AWS Configuration for turbocat DEV environment
# Covers orchestrator infra (DB, AWS creds) and shared ClickHouse destination.
# Per-connector secrets (Razorpay, Kapture, etc.) are managed dynamically
# via the orchestrator API when a connection is created.
#
# Usage: ./setup_aws_params_dev.sh

set -e

SERVICE_PREFIX="turbocat-dev"
AWS_REGION="<YOUR_AWS_REGION>"

echo "Setting up AWS configuration for turbocat DEV environment..."
echo "  Prefix: ${SERVICE_PREFIX}"
echo ""
read -p "This will overwrite existing parameters. Continue? (yes/no): " confirm
if [ "$confirm" != "yes" ]; then
    echo "Aborted."
    exit 1
fi

# =============================================================================
# Utility Functions
# =============================================================================

create_ssm_param() {
    local key=$1
    local value=$2
    local description=$3

    if [ -z "$value" ]; then
        echo "  Skipping empty value for ${SERVICE_PREFIX}.${key}"
        return
    fi

    echo "  SSM: ${SERVICE_PREFIX}.${key}"
    aws ssm put-parameter \
        --name "${SERVICE_PREFIX}.${key}" \
        --value "${value}" \
        --type "String" \
        --description "${description}" \
        --region "${AWS_REGION}" \
        --overwrite
}

create_secret() {
    local key=$1
    local value=$2
    local description=$3

    if [ -z "$value" ]; then
        echo "  Skipping empty value for ${SERVICE_PREFIX}.${key}"
        return
    fi

    echo "  Secret: ${SERVICE_PREFIX}.${key}"
    aws secretsmanager create-secret \
        --name "${SERVICE_PREFIX}.${key}" \
        --secret-string "${value}" \
        --description "${description}" \
        --region "${AWS_REGION}" \
        --tags '[{"Key":"Service","Value":"turbocat"},{"Key":"Environment","Value":"dev"}]' \
        2>/dev/null \
        || aws secretsmanager update-secret \
            --region "${AWS_REGION}" \
            --secret-id "${SERVICE_PREFIX}.${key}" \
            --secret-string "${value}"
}

# =============================================================================
# Orchestrator — Database (RDS)
# Non-sensitive fields in SSM, password in Secrets Manager.
# At deploy time, DATABASE_URL is assembled from these or injected directly.
# =============================================================================

create_ssm_param "database.host"   "" "RDS host for turbocat (DEV)"
create_ssm_param "database.port"   "5432"             "RDS port for turbocat (DEV)"
create_ssm_param "database.name"   "" "RDS database name for turbocat (DEV)"
create_ssm_param "database.user"   ""   "RDS user for turbocat (DEV)"
# TODO: fill in before running
create_secret    "database.password" "" "RDS password for turbocat (DEV)"

# =============================================================================
# Shared ClickHouse Destination
# =============================================================================

create_ssm_param "clickhouse.host"     "localhost"  "ClickHouse host for turbocat (DEV)"
create_ssm_param "clickhouse.port"     "9000"       "ClickHouse port for turbocat (DEV)"
create_ssm_param "clickhouse.database" "default"    "ClickHouse database for turbocat (DEV)"
create_ssm_param "clickhouse.user"     "default"    "ClickHouse user for turbocat (DEV)"
create_ssm_param "clickhouse.secure"   "false"      "ClickHouse TLS for turbocat (DEV)"
# TODO: fill in before running
create_secret    "clickhouse.password" "" "ClickHouse password for turbocat (DEV)"

# =============================================================================
# Orchestrator — Scheduler
# =============================================================================

create_ssm_param "scheduler.poll_interval_seconds" "30" "Job poll interval for turbocat (DEV)"

# =============================================================================
# Orchestrator — Auth
# JWT secret stored in Secrets Manager (sensitive). Algorithm and CORS in SSM.
# Generate secret with: python -c "import secrets; print(secrets.token_hex(32))"
# =============================================================================

# TODO: fill in before running
create_secret    "auth.jwt_secret"    "" "JWT signing secret for turbocat (DEV)"
create_ssm_param "auth.jwt_algorithm" "HS256" "JWT algorithm for turbocat (DEV)"
create_secret    "auth.agent_api_key" "" "Agent shared API key for turbocat (DEV)"
create_ssm_param "auth.cors_origins"  "*"     "Allowed CORS origins for turbocat (DEV)"

# =============================================================================
# Summary
# =============================================================================

echo ""
echo "Done. SSM parameters:"
aws ssm describe-parameters \
    --region "${AWS_REGION}" \
    --filters "Key=Name,Values=${SERVICE_PREFIX}" \
    --query 'Parameters[].Name' \
    --output table

echo ""
echo "Secrets:"
aws secretsmanager list-secrets \
    --region "${AWS_REGION}" \
    --filters "Key=name,Values=${SERVICE_PREFIX}" \
    --query 'SecretList[].Name' \
    --output table
