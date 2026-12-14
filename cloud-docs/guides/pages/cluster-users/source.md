---
title: "Manage Cluster Users (Console)"
description: "In Zilliz Cloud, you can create cluster users and assign them cluster roles to define the privileges, achieving data security."
---

# Manage Cluster Users (Console)

In Zilliz Cloud, you can create cluster users and assign them cluster roles to define the privileges, achieving data security.

Upon the creation of a cluster, a default user named `db_admin` is automatically generated. This user cannot be dropped. In addition to this default user, you can create more cluster users for fine-grained access control.

To manage cluster users, you must be an **Organization Owner** or a **Project Admin** or have a role with **Cluster_Admin** privileges.

<include target="saas">

<Admonition type="info" title="Notes">

This feature is available only to **Dedicated** clusters.

</Admonition>

</include>

## Create a cluster user

![Create Cluster User dialog with user, role, and password fields](https://zdoc-images.s3.us-west-2.amazonaws.com/create-cluster-user-dialog-with-user-role-and-password-fields.png "Create Cluster User dialog with user, role, and password fields")

<include target="saas">

<Procedures>

1. Navigate to your target cluster.

1. Switch to the **Users** tab.

1. Click on **+ User**.

1. Configure the user settings.

    - Input the name of the user.

    - (Optional) Enter the description of the user.

    - Grant this user either a built-in cluster role or [a custom cluster role](/docs/cluster-roles).

    - Set the password for this cluster user. This password will be used for [authentication](/docs/cluster-credentials).

1. Click on **Create**.

</Procedures>

</include>

<include target="paas">

<Procedures>

1. Navigate to your target cluster.

1. Switch to the **Users** tab.

1. Click on **+ User**.

1. Configure the user settings.

    - Input the name of the user.

    - (Optional) Enter the description of the user.

    - Grant this user either a built-in cluster role or [a custom cluster role](/docs/byoc/cluster-roles).

    - Set the password for this cluster user. This password will be used for [authentication](/docs/byoc/cluster-credentials).

1. Click on **Create**.

</Procedures>

</include>

<Admonition type="info" title="Notes">

Each cluster can have up to 500 cluster users.

</Admonition>

## Edit the role or desrciption of a cluster user

![Edit User Role dialog with built-in roles and role_01 in the dropdown](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-user-role-dialog-with-built-in-roles-and-role01-in-the-dropdown.png "Edit User Role dialog with built-in roles and role_01 in the dropdown")

<include target="saas">

<Procedures>

1. Navigate to your target cluster.

1. Switch to the **Users** tab.

1. Click on the **Edit** button next to your target user.

1. Edit the user settings.

    - (Optional) Enter the description of the user.

    - Grant this user either a built-in cluster role or [a custom cluster role](/docs/cluster-roles).

1. Click on **Confirm**.

</Procedures>

</include>

<include target="paas">

<Procedures>

1. Navigate to your target cluster.

1. Switch to the **Users** tab.

1. Click on the **Edit** button next to your target user.

1. Edit the user settings.

    - (Optional) Enter the description of the user.

    - Grant this user either a built-in cluster role or [a custom cluster role](/docs/byoc/cluster-roles).

1. Click on **Confirm**.

</Procedures>

</include>

## Drop a cluster user

<Admonition type="info" title="Notes">

The default user **db_admin** cannot be dropped.

</Admonition>

![Actions menu of the user_01 row with Reset Password and Drop options](https://zdoc-images.s3.us-west-2.amazonaws.com/actions-menu-of-the-user01-row-with-reset-password-and-drop-options.png "Actions menu of the user_01 row with Reset Password and Drop options")

<Procedures>

1. Navigate to your target cluster.

1. Switch to the **Users** tab.

1. Click on **...** under **Actions**.

1. Click on **Drop**.

1. Enter the cluster user name to confirm and click on **Drop**.

    ![Remove Cluster User confirmation dialog, type user_01 to confirm](https://zdoc-images.s3.us-west-2.amazonaws.com/remove-cluster-user-confirmation-dialog-type-user01-to-confirm.png "Remove Cluster User confirmation dialog, type user_01 to confirm")

</Procedures>
