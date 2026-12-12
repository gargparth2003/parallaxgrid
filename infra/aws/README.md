# AWS reference

No resources are deployed. A production adapter would use Bedrock through workload identity (for example, an EKS service account role) and grant only `bedrock:InvokeModel` on explicitly allowlisted model ARNs. Keep outbound egress restricted to approved AWS endpoints, place credentials in the runtime identity provider, and use CloudTrail for audit. Do not attach broad `AdministratorAccess` policies.
