---
title: "API Keys | Cloud"
slug: /manage-api-keys
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "API keys authenticate users and applications making requests to Zilliz Cloud. This guide describes the available key types and how to manage them. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-api-keys
sidebar_label: "API Keys"
sidebar_position: 58
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-api-keys/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# API Keys

API keys authenticate users and applications making requests to Zilliz Cloud. This guide describes the available key types and how to manage them.

## Overview\{#overview}

A personal API key represents an individual user and inherits that user's access.

A service account API key authenticates an application as its service account. The service account's roles determine its permissions, and all keys under the account share those permissions.

Use a service account API key for applications and automated workloads. For more information, see [Manage Service Accounts](./manage-service-accounts).

## Manage service account API keys\{#manage-service-account-api-keys}

Service account API keys authenticate as their associated service account. [Create the service account](./manage-service-accounts#create-a-service-account) and grant it the required roles before creating a key.

### Create an API key\{#create-an-api-key}

Each API key belongs to a service account. Save the key secret when it is displayed; it cannot be retrieved later.

<Procedures>

1. In the Zilliz Cloud console, open the target organization or project.

1. Click **Access Control** and switch to the **Service Account** tab.

1. Find the service account and click **...** in **Actions**. Then select **Manage API Keys**.

    ![YdetwTqS9hX51Jblueicub4Nntb](https://zdoc-images.s3.us-west-2.amazonaws.com/YdetwTqS9hX51Jblueicub4Nntb.png)

1. Create an API key and provide its name and expiration settings as applicable.

    ![Rbkxwgqxkhacx3bKrUdc5sMxnyd](https://zdoc-images.s3.us-west-2.amazonaws.com/Rbkxwgqxkhacx3bKrUdc5sMxnyd.png)

1. Copy or download the key and store it securely.

    ![GtvKbGwfuoM9L1xrULacdb5Pn6d](https://zdoc-images.s3.us-west-2.amazonaws.com/gtvkbgwfuom9l1xrulacdb5pn6d.png "GtvKbGwfuoM9L1xrULacdb5Pn6d")

</Procedures>

### View API key details\{#view-api-key-details}

![Xv9ywvdrKh8mFEbKErucJYyvnwh](https://zdoc-images.s3.us-west-2.amazonaws.com/Xv9ywvdrKh8mFEbKErucJYyvnwh.png)

<Procedures>

1. On the **Service Account** tab, find the target service account.

1. Click the number in the **API Keys** column to open its API key list.

1. Review the available key details and status.

    ![XKGjblgBeo4ei9xYBBCcoXiVnxh](https://zdoc-images.s3.us-west-2.amazonaws.com/xkgjblgbeo4ei9xybbccoxivnxh.png "XKGjblgBeo4ei9xYBBCcoXiVnxh")

</Procedures>

<Admonition type="info" title="Note">

The key secret is displayed only at creation and cannot be retrieved from the list.

</Admonition>

### Rotate an API key\{#rotate-an-api-key}

Create a replacement key before deleting the current key to allow applications to switch without interruption.

<Procedures>

1. Create a new API key under the same service account and save its secret.

1. Update the applications that use the current key to use the new key.

1. Verify that the applications work with the new key.

1. Delete the old key after all dependent applications have switched.

</Procedures>

Both keys use the service account's permissions while valid. Deleting the old key invalidates it for any applications still using it.

### Delete an API key\{#delete-an-api-key}

Before deleting a key, check that no application still depends on it.

<Procedures>

1. Open the service account's API key list.

    ![SdQfwvvuNhoInbb5CDMczWBgn2e](https://zdoc-images.s3.us-west-2.amazonaws.com/SdQfwvvuNhoInbb5CDMczWBgn2e.png)

1. Find the key and select the delete action.

    ![MXsZbkVdAoODGWxfAM8cyCHpn4b](https://zdoc-images.s3.us-west-2.amazonaws.com/mxszbkvdaoodgwxfam8cychpn4b.png "MXsZbkVdAoODGWxfAM8cyCHpn4b")

1. Review the warning and confirm the deletion.

</Procedures>

<Admonition type="warning" title="Warning">

Applications using a deleted key can no longer authenticate with it.

</Admonition>

## Manage your personal API key\{#manage-your-personal-api-key}

A personal API key is tied to your user account and inherits your access.

New users can create one when needed; it is not created automatically.

For production applications, use a service account API key.

### Create a personal API key\{#create-a-personal-api-key}

![CRvKbFbkWogcMIx9V7icJmxsnmc](https://zdoc-images.s3.us-west-2.amazonaws.com/crvkbfbkwogcmix9v7icjmxsnmc.png "CRvKbFbkWogcMIx9V7icJmxsnmc")

<Procedures>

1. In the Zilliz Cloud console, open your organization.

1. Click **Access Control** and select the **Personal Key** tab.

1. Click **+ Create My Personal Key**.

1. Copy your personal key secret.

</Procedures>

### View personal API key details\{#view-personal-api-key-details}

Open your personal key settings to review the available metadata.

![TvP3brmaCogx3TxFYefcR4ktnNb](https://zdoc-images.s3.us-west-2.amazonaws.com/tvp3brmacogx3txfyefcr4ktnnb.png "TvP3brmaCogx3TxFYefcR4ktnNb")

<Procedures>

1. In the Zilliz Cloud console, open your organization.

1. Click **Access Control** and select the **Personal Key** tab.

1. Click **...** in **Actions**.

1. Click **View Details**.

</Procedures>

### Reset a personal API key\{#reset-a-personal-api-key}

Use the reset action in your personal key settings if you need a replacement. Update any tools or applications using the old key.

<Procedures>

1. In the Zilliz Cloud console, open your organization.

1. Click **Access Control** and select the **Personal Key** tab.

1. Click **...** in **Actions**.

1. Click **Reset**.

    ![M1vJbyE0foMswxxEqMBc4Bf2nrc](https://zdoc-images.s3.us-west-2.amazonaws.com/m1vjbye0fomswxxeqmbc4bf2nrc.png "M1vJbyE0foMswxxEqMBc4Bf2nrc")

1. In the dialog box, enter "reset" and click **Reset**.

    ![NlaobrF9Ho3G5Rxddc9cOv48nIg](https://zdoc-images.s3.us-west-2.amazonaws.com/nlaobrf9ho3g5rxddc9cov48nig.png "NlaobrF9Ho3G5Rxddc9cOv48nIg")

</Procedures>

## Existing customized API keys\{#existing-customized-api-keys}

Existing customized API keys are migrated to service accounts. The existing key continues to authenticate as its associated service account, which carries the corresponding access.

Some legacy organization and project role combinations may not be editable in the new interface. If an entry cannot be edited, review its access and follow the console guidance to create a replacement service account.

## FAQ\{#faq}

### Can I retrieve a key secret later?\{#can-i-retrieve-a-key-secret-later}

No. Save the secret when it is first displayed. If a service account key is lost, create a replacement, update dependent applications, and delete the old key.

### What happens when a service account's roles change?\{#what-happens-when-a-service-accounts-roles-change}

Its valid keys authenticate as the same account and use its updated access. Review all workloads using the account before changing permissions.

### Can I use my personal API key in production?\{#can-i-use-my-personal-api-key-in-production}

Use a service account API key for production applications. A personal key is tied to an individual and can lose access when that user leaves the organization.
