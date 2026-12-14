---
title: "Data Security"
description: "Data security is integral to Zilliz Cloud. This document summarizes key measures and policies that Zilliz Cloud implements to safeguard your data comprehensively."
---

# Data Security

Data security is integral to Zilliz Cloud. This document summarizes key measures and policies that Zilliz Cloud implements to safeguard your data comprehensively.

## Account and Privacy Protection

Zilliz Cloud protects user data from registration onwards by:

- Using advanced cryptographic algorithms (SHA-256, bcrypt).

- Adhering to strict policies against internal storage of usernames and passwords.

<include target="paas">

## VPC Isolation in BYOC

Zilliz implements isolation between your VPC and ours to ensure data security in our BYOC solution. For details, refer to [Security assurance](/docs/byoc/byoc-intro#security-assurance) in [BYOC Overview](/docs/byoc/byoc-intro).

</include>

## Data Isolation & Residency

Zilliz Cloud provides robust isolation and protection for your clusters:

<include target="saas">

- **Multiple data residency options**: You can create clusters in your preferred cloud providers and regions. For details, refer to [Cloud Providers & Regions](./cloud-providers-and-regions).

</include>

<include target="paas">

- **Multiple data residency options**: You can create clusters in your preferred cloud providers and regions.

</include>

- **Dedicated Namespaces:** Each dedicated cluster operates in an isolated namespace with tailored network policies.

- **Separate Storage:** Data is stored separately in dedicated object storage buckets.

- **Distinct VPC or subnet:** The **Control Plane** (administrative tasks) and **Data Plane** (operational handling) reside in separate, isolated VPC or subnet.

## Authentication

Zilliz Cloud utilizes OAuth0 for secure user authentication:

- Supports Single Sign-On (SSO).

- Supports Multi-Factor Authentication (MFA).

- Provides cluster access through API keys and cluster credentials.

<include target="saas">

For details, refer to [Single Sign-on (SSO)](./single-sign-on), [MFA](/docs/multi-factor-auth), and [Cluster Credentials](/docs/cluster-credentials).

</include>

<include target="paas">

For details, refer to [Single Sign-on (SSO)](./single-sign-on), [MFA](/docs/byoc/multi-factor-auth), and [Cluster Credentials](/docs/byoc/cluster-credentials).

</include>

## Access Control

Granular and role-based access control:

- Hierarchical permissions (organization, project, cluster).

- Pre-defined roles to simplify permission assignments.

- Both intuitive operations on the console and programmatic access from your app are available.

For details, refer to Access Control Explained.

## Secure Network Access

Zilliz Cloud secures your network interactions through:

- **Console IP Allowlisting:** Restrict console access by allowed IP ranges (CIDR blocks).

<include target="saas">

- **Cluster IP Allowlisting**: Restrict cluster data plane network access by IP ranges.

</include>

- **Private Links:** Establish secure, private connections between your VPC and Zilliz Cloud control plane.

<include target="saas">

For details, refer to [Set up Cluster IP Allowlist](./setup-whitelist), [Set up a PrivateLink (AWS)](./setup-a-private-link-aws), [Set up a Private Service Connect (GCP)](./setup-a-private-link-gcp), and [Set up a Private Link (Azure)](./setup-a-private-link-azure).

</include>

## Data Encryption

### In Transit

- HTTPS/gRPC with TLS 1.2+.

- AES-256 encryption ensures secure data transfers.

### At Rest

- The stored data on Disk/Object Storage is encrypted using the AES-256 (256-bit Advanced Encryption Standard ) encryption algorithm.

## Audit Logging and Monitoring

Maintain visibility and accountability through audit logs:

- Record activities across both control-plane and data-plane.

- Stream logs directly to your storage solutions.

- Leverage third-party tools for log analysis.

For details, refer to [VectorDB Audit Logs](./audit-logs).

## Data Integrity and Backup

Ensure data availability and recovery:

- Automated and manual backup options.

- Recycle bin functionality for data restoration (with defined retention).

<include target="saas">

For details, refer to [Create Backup](./create-backup) and [Use Recycle Bin](/docs/use-recycle-bin).

</include>

<include target="paas">

For details, refer to [Create Backup](./create-backup) and [Use Recycle Bin](/docs/byoc/use-recycle-bin).

</include>

## Certificates and TLS

Zilliz Cloud ensures secure connections:

- Uses Let's Encrypt and AWS Certificate Manager for SSL certificates.

- Auto-renews certificates 30 days before expiration (validity: 90 days).

- Exclusively supports TLS 1.2 or higher.

<Admonition type="info" title="Notes">

Two-way TLS (mTLS) is currently not available.

</Admonition>

## Summary

Zilliz Cloud always places data security as its top priority. It emphasizes data security through comprehensive encryption, rigorous authentication, robust access control, private networking, and consistent auditing practices to maintain data confidentiality, integrity, and availability.
