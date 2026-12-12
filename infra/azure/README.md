# Azure reference

No resources are deployed. A production adapter would use Azure AI with managed identity and a narrowly scoped inference role. Restrict outbound traffic to approved Azure service endpoints, keep credentials out of browser code, use Key Vault references where secrets are unavoidable, and retain platform audit logs.
