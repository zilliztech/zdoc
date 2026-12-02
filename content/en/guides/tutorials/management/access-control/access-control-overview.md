---
title: "Access Control Explained | Cloud"
slug: /access-control-overview
sidebar_label: "Access Control Explained"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "The Zilliz Cloud access-control model has three levels | Cloud"
type: origin
token: NmFBwTRj9iFuC8kXno6cqRbmnfh
sidebar_position: 1
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# Access Control Explained

<NextChannel action="exclude">

Zilliz Cloud implements Role-Based Access Control (RBAC) to finely control access to resources in Zilliz Cloud. RBAC is a security measure that grants privileges to roles rather than directly to users. These roles, which contains specific privileges to resources, are then granted to users, enabling efficient management of user access control.

</NextChannel>

<NextChannel action="include">

Zilliz Cloud uses role-based access control (RBAC) to manage access to resources. In this model, privileges are granted to roles, and roles are assigned to principals, such as users, groups, and service accounts. A principal receives the privileges included in its assigned roles within the applicable scope.

</NextChannel>

The Zilliz Cloud access-control model has three levels:

- **Organization level**: Manage organization membership, organization roles, billing access, and SCIM-synced groups.

- **Project level**: Manage project membership, project roles, and access to project resources such as clusters.

- **Cluster level**: Manage database users, cluster roles, and data-plane privileges for databases, collections, and other cluster resources.

These levels work together, but they do not replace each other. A user may be able to sign in to an organization without having access to a project. A project member may be able to manage project resources without automatically having every database privilege inside a cluster. A cluster user may be able to search or insert data without being an organization administrator.

## How access control is organized\{#how-access-control-is-organized}

Zilliz Cloud separates access control into **platform** **access** (control plane) and **data** **access** (data plane).

![ZPr7w2ieThqUHtbmrwFcK2n1nDB](https://zdoc-images.s3.us-west-2.amazonaws.com/ZPr7w2ieThqUHtbmrwFcK2n1nDB.png)

- **Platform access** controls organization and project level actions in the Zilliz Cloud console and control-plane APIs, such as inviting members, managing billing, creating projects, configuring clusters, and managing project-level permissions.

- **Data access** controls actions inside a cluster, such as creating cluster users, creating cluster roles, granting privileges, creating collections, building indexes, inserting data, searching, querying, and deleting data.

This separation helps teams grant the minimum access needed for each responsibility. For example, a finance teammate may need billing access but no cluster data access. A developer may need access to one project and one cluster, but no organization administration privileges.

<NextChannel action="include">

For programmatic access using an API key, the key authenticates the request as its associated user or service account. The roles assigned to that identity determine the applicable permissions. API keys under the same service account share the service account’s permissions. For more information, see [Manage Service Accounts](./manage-service-accounts) and [API Keys](./manage-api-keys-next).

</NextChannel>

## Organization-level access\{#organization-level-access}

<NextChannel action="exclude">

An organization is the top-level boundary for Zilliz Cloud account access. Organization-level access controls what principals can do within an organization, such as managing members, billing, and organization settings.

The following workflow describes how to implement organization-level RBAC in Zilliz Cloud.

<Procedures>

1. [Manage Platform Users](./manage-platform-users#invite-organization-members), [View SCIM-Synced Groups](./view-scim-synced-groups), or [Manage Service Accounts](./manage-service-accounts) for an application or automated workload.

1. [Manage Platform Roles](./manage-platform-roles#manage-organization-roles) to the member, group, or service account. The privileges included in the role determine what the principal can do at the organization level.

</Procedures>

</NextChannel>

<NextChannel action="include">

An organization is the top-level boundary for Zilliz Cloud account access. 

The following is the workflow to implement organization-level RBAC in Zilliz Cloud.

<Procedures>

1. Invite organization members, sync groups from SCIM, or create an organization service account for an application or automated workload.

1. Assign the appropriate organization role to the member, group, or service account. The role's privileges determine what the principal can do at the organization level.

</Procedures>

</NextChannel>

## Project-Level access\{#project-level-access}

<NextChannel action="exclude">

A project is the main boundary for organizing cloud resources such as clusters and project-specific access policies. Project-level access controls who can work in a project and what they can do with project resources.

The following is the workflow to implement project-level RBAC in Zilliz Cloud.

<Procedures>

1. [Create a custom project role](./manage-platform-roles#custom-project-roles) or use [pre-defined project roles](./manage-platform-roles#predefined-project-roles).

    Each project role includes a predefined set of privileges that determines what the assigned members an do at the project level.

1. Invite project [members](./manage-platform-users#invite-project-members) and assign the project role to user.

    The project member automatically inherits the privileges included in the role.

</Procedures>

</NextChannel>

<NextChannel action="include">

A project is the main boundary for organizing cloud resources, such as clusters, and project-specific access policies. Project-level access controls which principals can access a project and what they can do with its resources.

The following workflow describes how to implement project-level RBAC in Zilliz Cloud.

<Procedures>

1. [Manage Platform Roles](./manage-platform-roles#custom-project-roles) or use a [Manage Platform Roles](./manage-platform-roles#predefined-project-roles). Each project role contains privileges that determine what an assigned principal can do within a project.

1. Assign the appropriate project role to a user, group, or service account that needs access to the project.

</Procedures>

An organization service account can be assigned access to selected projects. A project service account is limited to the project where it was created and cannot be assigned to another project. For more information, see [Manage Service Accounts](./manage-service-accounts).

</NextChannel>

## Cluster-Level access\{#cluster-level-access}

<NextChannel action="exclude">

Cluster-level access controls data-plane permissions inside a cluster. It uses cluster users, cluster roles, privileges, and privilege groups.

This level is important because project access and cluster data access answer different questions:

- Project access answers: "Can this account user work with this project and its cloud resources?"

- Cluster access answers: "Can this cluster user perform this operation on this database, collection, or cluster resource?"

The following diagram shows the complete workflow to implement RBAC in Zilliz Cloud.

</NextChannel>

<NextChannel action="include">

Cluster-level access controls data-plane operations within a cluster, such as creating collections, inserting data, and searching. The authentication and authorization path depends on the credentials used.

Applications can use an API key or cluster credentials to authenticate to supported data-plane APIs. When an application uses a service account API key, Zilliz Cloud evaluates the request based on the service account’s applicable roles and privileges. When an application uses cluster credentials, access is determined by the cluster user and its assigned cluster roles. The supported authentication methods may vary by deployment type.

The following diagram shows the workflow for managing cluster users, roles, and privileges.

</NextChannel>

![HMUjwspQzh8MUHbC5k2cP5epnCe](https://zdoc-images.s3.us-west-2.amazonaws.com/HMUjwspQzh8MUHbC5k2cP5epnCe.png)

<Procedures>

1. **Create a user:** In addition to the default user `db_admin` in Zilliz Cloud, you can create new users and set passwords to protect data security via the [web console](./cluster-users) or using [SDKs](./cluster-users-sdk).

1. **Create a role:** You can create customized roles via the [web console](./cluster-roles) or using [SDKs](./cluster-roles-sdk). The specific capabilities of a role are determined by its privileges.

1. **(Optional) Create a privilege group and add privileges to the privilege group:** Combine multiple [privileges](./cluster-privileges) into one privilege group to streamline the process of granting privileges to a role. In addition to the built-in privilege groups provided by Zilliz Cloud, you can also create your own customized privilege groups using the [SDKs](./cluster-privileges#custom-privilege-groups).

1. **Grant privileges or privilege groups to a role:** Define the capabilities of a role be granting privileges or privilege groups to this role. Currently you can only grant built-in privilege groups to a role on the [web console](./cluster-roles#create-a-custom-cluster-role). To grant specific privileges or customized privilege groups to a role, please [create a support ticket](http://support.zilliz.com) and then use the [SDKs](./cluster-roles-sdk#grant-a-privilege-group-to-a-role) instead.

1. **Grant roles to users:** Grant roles with certain privileges to users so that users can have the privileges of a role. A single role can be granted to multiple users. You can complete this step either via the [web console](./cluster-users#edit-the-role-or-desrciption-of-a-cluster-user) or using [SDKs](./cluster-users-sdk#grant-a-role-to-a-user).

</Procedures>

## How effective access is determined\{#how-effective-access-is-determined}

<NextChannel action="exclude">

A user's effective access is the final set of permissions they receive from all applicable assignments.

In practice:

- Organization roles determine what the user can do at the organization level.

- Project roles determine what the user can do inside a specific project.

- Cluster roles determine what the cluster user can do inside a specific cluster.

- Group-based assignments can add permissions for users who belong to synced groups.

- Direct user assignments and group assignments are combined.

If a user receives access from multiple sources, Zilliz Cloud should evaluate the combined permissions. For example, if a user directly receives Data Viewer access to a project and also belongs to a SCIM group with Data Operator access to the same project, the user's effective access should include the permissions granted by both assignments.

</NextChannel>

<NextChannel action="include">

A principal’s effective access is the set of permissions available from its applicable role assignments.

In practice:

- Organization roles determine what a principal can do at the organization level.

- Project roles determine what a principal can do within a specific project.

- Cluster roles determine what a cluster user can do within a specific cluster.

- Group-based assignments can add permissions for users who belong to synced groups.

- Direct user assignments and group assignments are combined.

- For a service account, all associated valid API keys use the permissions of that service account. Changes to the service account’s roles affect those keys.

If a user receives access from multiple sources, Zilliz Cloud evaluates the combined permissions. For example, if a user directly receives Data Viewer access to a project and also belongs to a SCIM group with Data Operator access to the same project, the user’s effective access includes the permissions granted by both assignments.

</NextChannel>

## Example Access Patterns\{#example-access-patterns}

- **Finance User**

    A finance teammate needs to manage invoices but does not need to access project resources or cluster data.

    - Invite the user to the organization.

    - Assign **Billing Admin**.

    - Do not assign project roles unless the user also needs project access.

    - Do not create a cluster user unless the user also needs data-plane access.

- **Project Owner**

    A team lead owns one project and needs to manage users, roles, clusters, and project resources.

    - Ensure the user is an organization member.

    - Invite the user to the target project.

    - Assign **Project Admin** for that project.

    - Grant cluster-level access only if the user also needs to connect to clusters and perform data-plane operations.

<NextChannel action="exclude">

- **Application Writer**

    An application needs to insert and update vectors in a production cluster but should not manage organization or project settings.

    - Create or identify the project where the production cluster lives.

    - Assign only the minimum project-level access needed for the application's credential owner.

    - Create a cluster user for the application.

    - Create or select a cluster role with write privileges on the required database or collection.

    - Grant that cluster role to the cluster user.

</NextChannel>

- **Application Writer**

    An application needs to insert and update vectors in a production cluster but does not need to manage organization or project settings.

    - Create a service account for the application.

    - Grant the service account only the project access and privileges required for the workload.

    - Create an API key for the service account and configure the application to use it.

    - Review the service account’s permissions when the workload’s requirements change.

<NextChannel action="include">

- **Read-Only Analyst**

    An analyst needs to inspect or query data but should not modify resources.

    - Invite the user to the target project.

    - Assign **Data Viewer** or a custom project role with read-only access.

    - If direct cluster access is needed, create a cluster user and assign a read-only cluster role or a custom cluster role limited to the required collections.

</NextChannel>

## Best Practices\{#best-practices}

- Grant **Org Owner** only to a small number of administrators.

- Use **Public** as the default baseline for users who only need to sign in to the organization.

- Prefer SCIM groups for team-based access that should follow identity-provider membership.

- Use project roles to separate project responsibilities across teams.

- Create custom project roles when built-in roles are broader than the actual job function.

- Use cluster roles for data-plane permissions, especially when access must be limited to specific databases or collections.

- Review effective access when a user has both direct assignments and group-based assignments.

<NextChannel action="exclude">

- Separate human access from application access whenever possible.

</NextChannel>

<NextChannel action="include">

- Use service accounts for applications and automated workloads, and grant each account only the access it needs.

- Review the impact on all applications using a service account before changing its roles.

</NextChannel>

- Remove stale users, groups, and cluster users as part of regular access reviews.

