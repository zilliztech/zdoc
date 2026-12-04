---
title: "Manage Platform Roles | Cloud"
slug: /manage-platform-roles
sidebar_label: "Manage Platform Roles"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This guide introduces the two types of platform roles in Zilliz Cloud organization roles and project roles, and explains how to manage them. | Cloud"
type: origin
token: MyKpwdBxUizDsukJm5Kc8orenbT
sidebar_position: 2
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# Manage Platform Roles

This guide introduces the two types of platform roles in Zilliz Cloud: organization roles and project roles, and explains how to manage them.

## Manage organization roles\{#manage-organization-roles}

<NextChannel action="exclude">

Organization roles control organization-level access. Use organization roles to manage permissions for members, groups, organization settings, billing and subscriptions, security settings, organization alerts, platform audit log visibility, API keys, project management, and recycle bin operations.

</NextChannel>

<NextChannel action="include">

Organization roles control organization-level access. They can be assigned to users, groups, or service accounts to grant permissions for organization-level resources and operations, such as managing members, service accounts, organization settings, billing and subscriptions, security settings, organization alerts, platform audit logs, API keys, projects, and the recycle bin.

</NextChannel>

<Admonition type="info" title="Note">

Organization roles are for organization-level resources only. They do not define cluster, database, or collection permissions.

</Admonition>

### Predefined organization roles\{#predefined-organization-roles}

The following table explains the 3 predefined organization roles.

| Role | Description | Can be edited? |
| --- | --- | --- |
| Organization Owner | <NextChannel action="exclude"><br/>Full organization-level administration, including access control, settings, billing, security, service principals, and project role assignments.<br/></NextChannel><br/><NextChannel action="include"><br/>Full organization-level administration, including access control, settings, billing, security, service account management, and project role assignments.<br/></NextChannel> | No |
| Billing Admin | Manage billing and subscriptions with read-only access to relevant organization and project context. | No |
| Public | Baseline login-only role automatically granted to every organization member. | No |

## Manage project roles\{#manage-project-roles}

<NextChannel action="exclude">

Project roles control access within a specific project. Use project roles to manage project members, cluster lifecycle operations, Lake-Search access, integrations, backups, migrations, alerts, volumes, and project-scoped data access.

<Admonition type="info" title="Note">

A project role belongs to a specific project. When you assign a project role, the assignment applies only to the selected project.

</Admonition>

</NextChannel>

<NextChannel action="include">

Project roles control access within a specific project. You can assign project roles to users, groups, or service accounts to grant permissions for project resources and operations, such as managing project members, cluster lifecycle operations, Lake-Search access, integrations, backups, migrations, alerts, volumes, and project-scoped data access.

<Admonition type="info" title="Note">

A project role assignment applies only to the selected project. An organization service account can be assigned roles in selected projects. A project service account is limited to the project where it was created and cannot be assigned to another project.

</Admonition>

</NextChannel>

### Predefined project roles\{#predefined-project-roles}

The following table explains the 4 pre-defined project roles.

| Role | Best for | Typical permissions |
| --- | --- | --- |
| Project Admin | Project owners and platform administrators. | Full project administration, including collaborators, roles, cluster lifecycle, compute, and data access. |
| Data Admin | Database administrators and platform engineers. | Data administration, such as scaling, backup, cluster operations, and data access. |
| Data Operator | Application teams and data engineers. | Read and write data operations with limited project administration. |
| Data Viewer | Analysts, developers, and read-only applications. | Read-only access for viewing, querying, and search workflows. |

### Custom project roles\{#custom-project-roles}

Create a custom project role when predefined roles do not match your team's responsibilities. A custom project role can combine platform permissions, compute permissions, and data access permissions within the project.

#### Create a custom project role\{#create-a-custom-project-role}

<Procedures>

1. Open the target project.

1. Go to **Access Control**.

1. Open the **Project Roles** tab.

1. Click **+ Project Role**.

    ![Dws7bcSgvoOV41xAua6ctoeWnne](https://zdoc-images.s3.us-west-2.amazonaws.com/dws7bcsgvoov41xaua6ctoewnne.png "Dws7bcSgvoOV41xAua6ctoeWnne")

1. Select a role template and click **Next**.

    ![DLN2bP14so0i6ixwm7ZcJSQunWh](https://zdoc-images.s3.us-west-2.amazonaws.com/dln2bp14so0i6ixwm7zcjsqunwh.png "DLN2bP14so0i6ixwm7ZcJSQunWh")

1. Enter the custom role name and description.

    ![V1l2bLSG4ohDmPx0tcLc4sNfnOh](https://zdoc-images.s3.us-west-2.amazonaws.com/v1l2blsg4ohdmpx0tclc4snfnoh.png "V1l2bLSG4ohDmPx0tcLc4sNfnOh")

1. Configure role access and click **Create**. For a full list of the privileges you can add to a custom project role, see [Resource Privilege Reference](./platform-privileges).

    ![WYcObHvfeoxf1NxoAPAcUsDqnfe](https://zdoc-images.s3.us-west-2.amazonaws.com/wycobhvfeoxf1nxoapacusdqnfe.png "WYcObHvfeoxf1NxoAPAcUsDqnfe")

</Procedures>

#### Edit a custom project role\{#edit-a-custom-project-role}

<NextChannel action="exclude">

Edit a custom project role when the permission set needs to change. Changes apply to all users, groups, or customized API keys that are granted the role.

</NextChannel>

<NextChannel action="include">

Edit a custom project role when its permissions need to change. Changes apply to all users, groups, and service accounts assigned the role. For a service account, the updated permissions also apply to its existing valid API keys.

</NextChannel>

<Procedures>

1. Open the target project.

1. Go to **Access Control**.

1. Open the **Project Roles** tab.

1. Find the target custom role, and select **Edit** from the **Actions** menu.

    ![Aa8abycndoS4PhxLz2Icycrtnxh](https://zdoc-images.s3.us-west-2.amazonaws.com/aa8abycndos4phxlz2icycrtnxh.png "Aa8abycndoS4PhxLz2Icycrtnxh")

1. Update the role details or permissions and click **Save**.

    ![JZf2b6Ft8ock1oxWaiOctKnKnVc](https://zdoc-images.s3.us-west-2.amazonaws.com/jzf2b6ft8ock1oxwaioctknknvc.png "JZf2b6Ft8ock1oxWaiOctKnKnVc")

</Procedures>

#### Delete a custom project role\{#delete-a-custom-project-role}

<NextChannel action="exclude">

<Admonition type="info" title="Note">

You cannot delete a project role that is still assigned to users, groups, or service principals. Remove existing assignments before deleting the role.

</Admonition>

</NextChannel>

<NextChannel action="include">

<Admonition type="info" title="Note">

You cannot delete a project role that is still assigned to users, groups, or service accounts. Remove the existing assignments before deleting the role.

</Admonition>

</NextChannel>

![OPS4bxKb5o20eZxM8yFciLiWnNK](https://zdoc-images.s3.us-west-2.amazonaws.com/ops4bxkb5o20ezxm8yfciliwnnk.png "OPS4bxKb5o20eZxM8yFciLiWnNK")

<Procedures>

1. Open the target project.

1. Go to **Access Control**.

1. Open the **Project Roles** tab.

1. Find the target custom role, and select **Delete** from the **Actions** menu.

1. Confirm the deletion.

</Procedures>