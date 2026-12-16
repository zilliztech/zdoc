---
title: "Shared Responsibilities | BYOC"
slug: /shared-responsibilities
beta: CONTACT SALES
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "This page outlines the responsibilities of Zilliz Cloud and BYOC users to clarify the division of tasks related to cloud management, upgrades, security, access control, service availability, and technical support, ensuring smooth collaboration while maintaining a secure and efficient operation environment. | BYOC"
type: origin
displayed_sidebar: default
token: cloud-shared-responsibilities
sidebar_label: "Shared Responsibilities"
sidebar_position: 23
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/shared-responsibilities/source.md"

---

# Shared Responsibilities

This page outlines the responsibilities of Zilliz Cloud and BYOC users to clarify the division of tasks related to cloud management, upgrades, security, access control, service availability, and technical support, ensuring smooth collaboration while maintaining a secure and efficient operation environment.

## Cloud Management\{#cloud-management}

| Task | Zilliz BYOC | Customer |
| --- | --- | --- |
| Set up VPC |  | ✔ |
| Manage EC2 instances | ✔ |  |
| Manage Kubernetes cluster | ✔ |  |
| Manage S3 bucket |  | ✔ |
| Provision Milvus instance | ✔ |  |

## Upgrade and security\{#upgrade-and-security}

| Task | Zilliz BYOC | Customer |
| --- | --- | --- |
| Upgrade Milvus instance | ✔ |  |
| Patch software vulnerabilities | ✔ |  |
| Patch infrastructure vulnerabilities | ✔ | ✔ |
| Scale resoures | ✔ | ✔ |

## Access control\{#access-control}

| Task | Zilliz BYOC | Customer |
| --- | --- | --- |
| Manage IAM roles and service accounts | ✔ | ✔ |
| Implement access control & auditing | ✔ | ✔ |

## Service availability\{#service-availability}

| Task | Zilliz BYOC | Customer |
| --- | --- | --- |
| Disaster recovery (DR) | ✔ | ✔ |
| Service level agreement (SLA) | ✔ | ✔ |

## Technical support\{#technical-support}

| Task | Zilliz BYOC | Customer |
| --- | --- | --- |
| Logging |  | ✔ |
| Audit logging | ✔ | ✔ |
| Monitoring | ✔ |  |
| Break-glass access | ✔ | ✔ |
