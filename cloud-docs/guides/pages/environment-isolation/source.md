---
title: "Environment Isolation"
description: "Proper environment isolation and access control are essential in enterprise application development and deployment. Zilliz Cloud offers flexible isolation through a hierarchical structure of Organizations, Projects, and Clusters. This guide helps you select the most appropriate strategy based on your operational, security, and financial requirements."
---

# Environment Isolation

Proper environment isolation and access control are essential in enterprise application development and deployment. Zilliz Cloud offers flexible isolation through a hierarchical structure of **Organizations**, **Projects**, and **Clusters**. This guide helps you select the most appropriate strategy based on your operational, security, and financial requirements.

<include target="saas">

## Organization-level isolation

Organization-level isolation is the most secure option.

**Best suited for:**

- Separate billing accounts (e.g., multiple different AWS subscription accounts)

- Independent invoice and cost management

- Strict user access boundaries across environments

**How to implement:**

- Create a distinct [organization](/docs/organization-settings) for each environment (e.g., production, development, testing)

- Each organization can be linked to a unique [payment method](/docs/payment-billing)

- By default, only one single organization is supported by Zilliz Cloud. If you need multiple organizations, please submit a request in the [Support Portal](https://support.zilliz.com/hc/en-us).

</include>

## Project-level isolation

This option is recommended for most enterprise-grade production deployments where billing separation is not a requirement.

**Best suited for:**

<include target="saas">

- Shared billing across environments under a single payment method

- Tracking resource [usage](/docs/analyze-cost) by environment

- Managing user [roles](/docs/manage-platform-roles) with moderate isolation

</include>

<include target="paas">

- Managing user [roles](/docs/byoc/manage-platform-roles) with moderate isolation

</include>

**Benefits:**

<include target="saas">

- Fine-grained user access control at the [project](/docs/manage-projects) level

</include>

<include target="paas">

- Fine-grained user access control at the [project](/docs/byoc/manage-projects) level

</include>

- Consolidated billing with per-environment usage tracking

- Sufficient isolation for most enterprise use cases

## Cluster-level isolation

This is the most agile and lightweight option.

**Best suited for:**

- Small teams focused on rapid iteration

- Minimal access control needs

- Basic workload separation

**Features:**

- Multiple [clusters](./manage-cluster) under the same project

- Each cluster has dedicated compute/storage resources for workload isolation

<include target="saas">

- Centralized [monitoring](/docs/metrics-alerts-reference) for easier operation and management

</include>

<include target="paas">

- Centralized [monitoring](/docs/byoc/metrics-alerts-reference) for easier operation and management

</include>

## Choosing the right isolation strategy

Use the following flow to guide your decision:

1. **Do you need separate billing or invoices?**
 → Yes: Use **Organization-level isolation**

1. **Do you need role-based access control per environment?**
 → Yes: Use **Project-level isolation**

1. **Neither of the above?**
 → Use **Cluster-level isolation** for simplicity

For tailored recommendations, please contact the [Zilliz Cloud Support Team](https://support.zilliz.com/hc/en-us).
