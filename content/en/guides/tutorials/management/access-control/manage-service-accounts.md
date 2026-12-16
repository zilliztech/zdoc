---
title: "Manage Service Accounts | Cloud"
slug: /manage-service-accounts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "This guide explains how to create and manage service accounts in Zilliz Cloud. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-service-accounts
sidebar_label: "Manage Service Accounts"
sidebar_position: 109
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-service-accounts/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Manage Service Accounts

This guide explains how to create and manage service accounts in Zilliz Cloud.

## Overview\{#overview}

A service account is a non-human identity for an application or automated workload. Its assigned roles determine its access to Zilliz Cloud resources. API keys authenticate the service account and share its access permissions. For details about creating and rotating keys, see [API Keys](./manage-api-keys).

<Admonition type="info" title="Note">

To create or manage service accounts, you need the corresponding service account, role assignment, and API key management permissions within the relevant organization or project.

</Admonition>

## Create a service account\{#create-a-service-account}

You can create a service account at the organization or project level. An organization service account can be assigned to selected projects. A project service account is created for the current project and cannot be assigned to another project.

### Create an organization service account\{#create-an-organization-service-account}

Create an organization service account when an application needs organization-level access or access to one or more projects. The following image shows the basic settings and use-case selection.

![Qg9Uwc7eKhP7tVbL8YYc8reLnqf](https://zdoc-images.s3.us-west-2.amazonaws.com/Qg9Uwc7eKhP7tVbL8YYc8reLnqf.png)

<Procedures>

1. In the Zilliz Cloud console, navigate to your target organization.

1. Click **Access Control** and switch to the **Service Account** tab.

1. Click **+ Service Account**.

1. Enter a **Name** and an optional **Description**.

1. Select the use case that matches the required access.

    Select **Project Management and Data Access** for project-level access, or select the appropriate organization-level management option.

    For project-level access, click **Next**, select the projects, and optionally assign project roles for each project. You can assign roles now or let a Project Admin assign them later.

1. Review the settings and click **Create**.

</Procedures>

<Admonition type="info" title="Note">

Assign only the access the workload requires. Changes to a service account's roles affect applications using its existing API keys.

</Admonition>

### Create a project service account\{#create-a-project-service-account}

Create a project service account when the application only needs access within the current project. The following image shows the project-level creation form.

![AvvbwijXVhrGNgbqjsHcWsHznGh](https://zdoc-images.s3.us-west-2.amazonaws.com/AvvbwijXVhrGNgbqjsHcWsHznGh.png)

<Procedures>

1. In the Zilliz Cloud console, open the target project.

1. Click **Access Control** and switch to the **Service Account** tab.

1. Click **+ Service Account**.

1. Enter a **Name** and an optional **Description**.

1. Under **Assign Roles in Current Project**, select the project roles appropriate for the workload.

1. Click **Create**.

</Procedures>

<Admonition type="info" title="Note">

A service account created in a project is limited to that project. It cannot be assigned to another project later.

</Admonition>

## Manage service accounts\{#manage-service-accounts}

### View service accounts\{#view-service-accounts}

Use the service account list to review status, access, API keys, and creation details.

![UR0QwFqmfhvhutbMSSjctkE0nVU](https://zdoc-images.s3.us-west-2.amazonaws.com/UR0QwFqmfhvhutbMSSjctkE0nVU.png)

<Procedures>

1. In the Zilliz Cloud console, open your organization or target project.

1. Click **Access Control** and select the **Service Account** tab.

1. Use the search field or filters to find the service account. Review its status, roles, project access, creation level, and other details.

1. To view associated API keys, click the number in the **API Keys** column.

</Procedures>

### Edit a service account\{#edit-a-service-account}

Edit a service account when its description or access needs to change. The available settings depend on your permissions and the service account's creation level.

![HcLiwz3PZhHaFbbivbwcyFRdnrf](https://zdoc-images.s3.us-west-2.amazonaws.com/HcLiwz3PZhHaFbbivbwcyFRdnrf.png)

<Procedures>

1. Go to **Access Control** and select the **Service Account** tab in your organization or project.

1. Find the service account and click **Edit** in the **Actions** column.

1. Update the available settings. To change access, select the appropriate use case and configure its project roles if applicable.

1. Review the changes and click **Save**.

</Procedures>

<Admonition type="info" title="Note">

Changes to a service account's access apply to its existing valid API keys. Review the workloads that use the account before changing its roles or project access.

</Admonition>

### Disable or enable a service account\{#disable-or-enable-a-service-account}

Disabling a service account prevents its API keys from authenticating. When you enable it again, keys that remain valid can be used again.

![RREQw7aGbh8t2vb7CkJcb7jenxe](https://zdoc-images.s3.us-west-2.amazonaws.com/RREQw7aGbh8t2vb7CkJcb7jenxe.png)

<Procedures>

1. Go to **Access Control** and select the **Service Account** tab.

1. Find the service account and click **...** in the **Actions** column.

1. Select **Disable** or **Enable**, as applicable, and follow the confirmation prompts.

</Procedures>

The available actions depend on your permissions and the service account's creation level.

### Delete a service account\{#delete-a-service-account}

Delete a service account when it is no longer needed.

You need to delete all associated API keys before deleting the service account.

![RwQDwMYjNhuW6rbK2Tcc9SYOn8e](https://zdoc-images.s3.us-west-2.amazonaws.com/RwQDwMYjNhuW6rbK2Tcc9SYOn8e.png)

<Procedures>

1. Go to **Access Control** and select the **Service Account** tab.

1. Find the service account and click **...** in the **Actions** column.

1. Select **Delete**. If the action is unavailable, resolve the prerequisites shown in the console.

1. Review and confirm the deletion.

</Procedures>

<Admonition type="info" title="Note">

Deleting a service account invalidates its associated credentials and can interrupt applications that use them. Verify that dependent workloads have moved to another identity before deletion.

</Admonition>

## Existing customized API keys\{#existing-customized-api-keys}

Each existing customized API key is represented by a service account after migration. Some legacy role combinations may not be editable in the new service account interface. Review the existing access and follow the console guidance if you need to create a replacement service account.
