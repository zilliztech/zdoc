---
title: "Identity Management Overview | Cloud"
slug: /identity-management-overview
sidebar_label: "Identity Management Overview"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "(placeholder) | Cloud"
type: origin
token: Eez3wXKnPii2DekIQ76c9jbtnWd
sidebar_position: 1
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


# Identity Management Overview

<NextChannel action="exclude">

Zilliz Cloud uses identities to represent the people, groups that can access an organization, project, cluster, API, or SDK workflow. Identity management controls who exists in Zilliz Cloud and how those identities are invited, synchronized, created, removed, or authenticated. [Access control](./access-control-overview) then determines what those identities can access and what actions they can perform. 

</NextChannel>

<NextChannel action="include">

Zilliz Cloud uses identities to represent the people, groups, and applications that access its resources. Identity management controls how these identities are created, invited, synchronized, removed, or authenticated. [Access Control Explained](./access-control-overview) determines what each identity can access and which actions it can perform.

</NextChannel>

# Identity and access model\{#identity-and-access-model}

The access control model in Zilliz Cloud is built around two concepts: **principals** and **roles**. A principal is an identity that can be authorized. A role is a named set of permissions. Assigning a role to a principal grants the permissions in that role within the role's scope. 

| Concept | Meaning | Examples |
| --- | --- | --- |
| Principal | An identity that can be granted access. | Organization members, project members, cluster users, groups<NextChannel action="include">, service accounts</NextChannel>. |
| Role | A named permission set. | Organization Owner, Billing Admin, Project Admin, Data Admin, Data Operator, Data Viewer, custom roles. |
| Role assignment | The act of granting a role to a principal. | Grant a project role to a user in Project A.<br/><NextChannel action="include">Grant a project role to a user or service account in Project A.</NextChannel> |
| Scope | The boundary where the role applies. | Organization, project, cluster. |
| Effective access | The final access after direct assignments and group assignments are combined. | A user gets Data Viewer from a synced group and Data Admin from a direct project role assignment. |

# Principals\{#principals}

The following table lists the multiple types of principals in Zilliz Cloud.

| Principal type | Scope | Used for |
| --- | --- | --- |
| Organization member | Organization | Console sign-in, organization roles, and project access assignment. |
| Project member | Project | Access to a specific project and its project-level resources. |
| Cluster user | Cluster | Cluster-level and data-plane access, such as database, collection, search, query, and write operations. |
| Group | Organization | Groups synchronized from an identity provider through SCIM. |
| <NextChannel action="include">Service account</NextChannel> | <NextChannel action="include">Organization or project</NextChannel> | <NextChannel action="include">Access for applications, scripts, CI/CD jobs, and other automated workloads.<br/></NextChannel> |

# How principal types relate to each other\{#how-principal-types-relate-to-each-other}

A person may appear at multiple scopes. For example, a user can be an organization member, a project member in one or more projects, and a cluster user for data-plane access. These identities are managed at different levels because they protect different resource boundaries.

<NextChannel action="include">

A service account is a separate non-human identity used by an application or automated workload. Its access depends on the roles assigned to it.

</NextChannel>

| Identity | What it controls | Important boundary |
| --- | --- | --- |
| Organization member | Whether a person belongs to the organization and can sign in to the console. | Organization membership does not automatically mean access to every project or cluster. |
| Project member | Whether a user or group can access a specific project. | Project access must be granted for a specific project. Cross-project wildcard authorization is not supported. |
| Cluster user | Whether an identity can access cluster resources and data-plane operations. | Cluster users are managed per cluster and can have cluster roles independent of organization roles. |
| <NextChannel action="include">Service account</NextChannel> | <NextChannel action="include">What an application or automated workload can access through its assigned roles.</NextChannel> | <NextChannel action="include">An organization service account can be assigned access to selected projects. A project service account is limited to the project where it was created and cannot be assigned to another project.</NextChannel> |

# Groups\{#groups}

Zilliz Cloud supports group-based access assignment so that you can manage permissions for teams instead of assigning roles to every user individually. Groups are especially useful when your identity provider is the source of truth for team membership.

Groups are synchronized from an external identity provider through [SCIM](./scim-provisioning-overview). Zilliz Cloud does not support creating local groups or editing group membership locally. Manage group membership in your identity provider, and manage role assignments in Zilliz Cloud.

<NextChannel action="include">

# Service accounts\{#service-accounts}

Use service accounts for applications and automated workloads, such as scripts and CI/CD jobs. A service account is a non-human identity whose access is determined by its assigned roles.

Applications authenticate as a service account using its API keys. All API keys under the same service account share its permissions. If the service account’s roles change, the updated permissions apply to its existing valid API keys.

You can create a service account at the organization or project level. An organization service account can be assigned access to selected projects, while a project service account is limited to the project where it was created.

For instructions, see [Manage Service Accounts](./manage-service-accounts) and [API Keys](./manage-api-keys-next).

</NextChannel>