# Google Cloud reference

No resources are deployed. A production adapter would call Vertex AI through workload identity federation and a dedicated service account with only the required prediction permissions. Restrict egress, pin allowed projects/regions, store any non-federated credentials in Secret Manager, and enable Cloud Audit Logs.
