#!/usr/bin/env bash
set -euo pipefail
PROJECT=fazaswara-a1a61
POOL=fazaswara-ci
PROVIDER=github-main
SA=github-fazaswara-deploy
REPO_ID=1498067005
OWNER_ID=337093432
SA_EMAIL="$SA@$PROJECT.iam.gserviceaccount.com"

# Run once with a Google Cloud account authorized to manage IAM for this project.
# Refuse to reuse an existing pool or service account without review.
if gcloud iam workload-identity-pools describe "$POOL" --location=global --project="$PROJECT" >/dev/null 2>&1 ||
   gcloud iam service-accounts describe "$SA_EMAIL" --project="$PROJECT" >/dev/null 2>&1; then
  echo "CI identity already exists; review it before rerunning setup." >&2
  exit 1
fi
NUMBER=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  firebasehosting.googleapis.com firebaserules.googleapis.com serviceusage.googleapis.com --project="$PROJECT"
gcloud iam workload-identity-pools create "$POOL" --location=global --project="$PROJECT" \
  --display-name="FAZASWARA GitHub deploy"
gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" \
  --location=global --project="$PROJECT" --workload-identity-pool="$POOL" \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
  --attribute-condition="assertion.repository_id == '$REPO_ID' && assertion.repository_owner_id == '$OWNER_ID' && assertion.ref == 'refs/heads/main'"
gcloud iam service-accounts create "$SA" --project="$PROJECT" --display-name="FAZASWARA GitHub deploy"
for ROLE in roles/firebasehosting.admin roles/firebaserules.admin roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA_EMAIL" \
    --role="$ROLE" --condition=None --quiet >/dev/null
done
gcloud iam service-accounts add-iam-policy-binding "$SA_EMAIL" --project="$PROJECT" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/$POOL/attribute.repository_id/$REPO_ID" --quiet >/dev/null
echo "CI READY"
echo "Provider projects/$NUMBER/locations/global/workloadIdentityPools/$POOL/providers/$PROVIDER"
echo "Service account $SA_EMAIL"
