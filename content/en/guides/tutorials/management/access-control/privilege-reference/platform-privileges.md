---
title: "Platform Resource Privilege | Cloud"
slug: /platform-privileges
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "This reference lists the platform resource privileges used by Zilliz Cloud access control and shows how the built-in organization and project roles map to those privileges. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-platform-privileges
sidebar_label: "Platform Privileges"
sidebar_position: 22
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/platform-privileges/source.md"

---

import Admonition from '@theme/Admonition';

# Platform Resource Privilege

This reference lists the platform resource privileges used by Zilliz Cloud access control and shows how the built-in organization and project roles map to those privileges.

Use this page when you need to answer questions such as:

- Which privileges are available for each platform resource?

- Which resources support object-level role grants?

- What does each built-in organization or project role include?

- When should access be managed at the organization level, project level, or cluster level?

For cluster data-plane privileges, see [Privileges & Privilege Groups](./cluster-privileges). This page focuses on organization-level and project-level platform resources.

## How to read this reference\{#how-to-read-this-reference}

Each resource entry includes the following fields:

| Field | Description |
| --- | --- |
| **Domain** | The access-control domain where the resource belongs, such as IAM, organization, project, or data. |
| **Resource** | The resource type controlled by the privilege set. |
| **Available privileges** | The actions that can be granted for the resource. |
| **Object-level grant** | Whether the privilege can be granted on an individual object instead of the whole resource type. |
| **Built-in role access** | The access granted by each built-in organization or project role. |

The role mapping tables use the following values:

| Value | Meaning |
| --- | --- |
| `*` | The role includes all listed privileges for the resource. |
| `view` | The role can view the resource. |
| `view, modify` | The role can view and modify the resource. |
| `Read` | The role can read data for the resource. |
| `Read, Write` | The role can read and write data for the resource. |
| `-` | The role does not include privileges for the resource. |

Project role assignments apply only to the selected project, including when the assignee is a service account. An organization service account can be assigned roles in selected projects. A project service account is limited to the project where it was created.

## Predefined roles covered\{#predefined-roles-covered}

This reference covers the following built-in roles:

| Scope | Predefined roles |
| --- | --- |
| Organization | Org Owner, Billing Admin, Public |
| Project | Project Admin, Data Admin, Data Operator, Data Viewer |

## RBAC resources\{#rbac-resources}

IAM resources control the identities, credentials, and roles used by the Zilliz Cloud platform. These include users, groups, service accounts, API keys, and role assignments.

| Resource | Display category | Available privileges | Object-level grant | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `org_member` | Identity | view, create, modify, delete | No | `*` | `view` | `-` | `-` | `-` | `-` | `-` |
| `project_member` | Identity | view, create, modify, delete | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `group` | Identity | view, create, modify, delete | No | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| `service_account` | Credential | view, create, modify, delete | No | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| `org_role` | Role | view, grant | No | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| `project_role` | Role | view, grant | No | `*` across all projects | `-` | `-` | `*` in the assigned project | `view` in the assigned project | `view` in the assigned project | `view` in the assigned project |
| `project_custom_role` | Role | view, create, modify, delete, grant | No | `*` | `-` | `-` | `*` | `-` | `-` | `-` |

<Admonition type="info" title="Notes">

- Personal API keys are associated with individual users and use their access permissions. Each user can reset their own personal API key.

- A service account is an identity that can be assigned organization and project roles. Its API keys authenticate requests as that service account and use its permissions. All valid API keys under the same service account share those permissions.

- Permissions to manage service accounts, manage their API keys, and assign roles are separate. Permission to manage API keys does not automatically grant permission to assign roles.

- Project role assignments are project-scoped. A Project Admin can manage project roles only within the project where the role is assigned.

- An organization service account can be assigned roles in selected projects. A project service account is limited to the project where it was created.

</Admonition>

## Organization resources\{#organization-resources}

Organization resources control organization-wide settings and capabilities.

| Resource | Description | Available privileges | Object-level grant | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Org Control Ops | Organization settings and organization-level operations | view, modify, delete | No | `*` | `view` | `view` | `-` | `-` | `-` | `-` |
| Billing & Cost | Billing, cost, payment, usage, and organization alert access | view, manage | No | `*` | `*` | `-` | `-` | `-` | `-` | `-` |
| Authentication | Organization authentication settings | view, manage | No | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| Recovery (Recycle Bin) | Organization recycle bin and recovery actions | view, manage | No | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| Project | Project provisioning | create | No | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| All project | Organization-wide project visibility | view | No | `*` | `-` | `-` | `-` | `-` | `-` | `-` |

Organization resources are not project-scoped. Grant these privileges only to users, groups, or service accounts that need the corresponding organization-level access.

## Project resources\{#project-resources}

Project resources control project lifecycle, project capabilities, resource provisioning, and project-scoped resource operations.

### Project lifecycle\{#project-lifecycle}

| Resource | Available privileges | Object-level grant | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Project | view, modify, delete, update_plan, update_region | Yes | `-` | `-` | `-` | `*` in the assigned project | `view` | `view` | `view` |

### Project control capabilities\{#project-control-capabilities}

| Resource | Description | Available privileges | Object-level grant | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Security | Project security configuration | view, manage | No | `-` | `-` | `-` | `*` | `view` | `view` | `view` |
| Backup | Project backup configuration and backup access | view, manage | No | `-` | `-` | `-` | `*` | `view` | `view` | `view` |
| Observability | Project monitoring, metrics, and observability access | view, manage | No | `-` | `-` | `-` | `*` | `*` | `view` | `view` |
| Service account | Project service account and API key access. | view, manage | No | `*` | `-` | `-` | `*` | `-` | `-` | `-` |

### Resource provisioning\{#resource-provisioning}

Resource provisioning privileges control who can create project resources. These privileges are not object-level grants because the target resource does not exist yet.

| Resource | Display category | Available privileges | Object-level grant | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `serving_cluster` | Compute & storage | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `on_demand_cluster` | Compute & storage | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `volume` | Compute & storage | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `storage_integration` | Integration | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `model_provider_integration` | Integration | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `kms_integration` | Integration | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `datadog_integration` | Integration | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |

### Resource lifecycle\{#resource-lifecycle}

Resource lifecycle privileges control operations on existing project resources.

| Resource | Display category | Available privileges | Object-level grant | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `serving_cluster` | Compute & storage | view, modify, delete, scale | Yes | `-` | `-` | `-` | `*` | `*` | `view` | `view` |
| `on_demand_cluster` | Compute & storage | view, modify, delete, scale | Yes | `-` | `-` | `-` | `*` | `*` | `view` | `view` |
| `volume` | Compute & storage | view, modify, delete, usage | Yes | `-` | `-` | `-` | `*` | `*` | `view, modify` | `view` |
| `storage_integration` | Integration | view, modify, delete, usage | Yes | `-` | `-` | `-` | `*` | `*` | `view, modify` | `view` |
| `model_provider_integration` | Integration | view, modify, delete, usage | Yes | `-` | `-` | `-` | `*` | `*` | `view, modify` | `view` |
| `kms_integration` | Integration | view, modify, delete, usage | Yes | `-` | `-` | `-` | `*` | `*` | `view, modify` | `view` |
| `datadog_integration` | Integration | view, modify, delete, usage | Yes | `-` | `-` | `-` | `*` | `*` | `-` | `-` |

## Data resources\{#data-resources}

Data resources control project-level access to data-bearing resources. These privileges are separate from cluster-level RBAC. Use project-level data privileges to control broad access from the Zilliz Cloud platform, and use cluster roles and privilege groups to control fine-grained database and collection operations inside a cluster.

| Resource | Display category | Available privileges | Object-level grant | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `serving_cluster_data` | Compute & storage | Read, Write, &ast; | Yes | `-` | `-` | `-` | `*` | `*` | `Read, Write` | `Read` |
| `on_demand_compute_data` | Compute & storage | Read, Write, &ast; | No | `-` | `-` | `-` | `*` | `*` | `Read, Write` | `Read` |
| `volume_data` | Compute & storage | Read, Write, &ast; | Yes | `-` | `-` | `-` | `*` | `*` | `Read, Write` | `Read` |

When configuring data privileges, `Write` implies `Read`. Selecting `*` grants both `Read` and `Write`.

## Object-level grants\{#object-level-grants}

Some resources support object-level grants. Object-level grants let administrators assign access to a specific object, such as a specific project resource, cluster, volume, or integration.

Use object-level grants when access should be narrow:

- Grant a Data Viewer role access to view one project.

- Grant a Data Operator role access to operate one volume or integration.

- Grant a data role access to read or write one data resource instead of all data resources in the project.

Resources without object-level grants are managed at the broader organization or project scope.
