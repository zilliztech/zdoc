---
title: "Manage Cluster Roles (Console) | Cloud"
slug: /cluster-roles
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "A cluster role defines the privileges that a user has within the cluster. More specifically, the cluster role controls a cluster user's privileges on the cluster, database, and collection level. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-cluster-roles
sidebar_label: "Manage Cluster Roles (Console)"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/cluster-roles/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Manage Cluster Roles (Console)

A cluster role defines the privileges that a user has within the cluster. More specifically, the cluster role controls a cluster user's privileges on the cluster, database, and collection level.

Zilliz Cloud provides two types of cluster roles: built-in roles and customs roles.

To manage cluster roles, you must be an **Organization Owner** or a **Project Admin** or have a role with **Cluster_Admin** privileges.

## Built-in cluster roles\{#built-in-cluster-roles}

Zilliz Cloud provides three built-in cluster roles with different privileges commonly needed in a vector database system. The built-in roles cannot be edited or dropped.

- **Admin**: A Cluster Admin role has full privileges to manage a cluster and all its resources (databases, collections).

    The following table lists the corresponding UI and API privileges of this role.

    <table>
       <tr>
         <th><p><strong>UI Privileges</strong></p></th>
         <th><p><strong>Data Plane RESTful API (V2) Privileges</strong></p></th>
       </tr>
       <tr>
         <td><ul><li><p>Manage the cluster properties (CU size, Replica count, auto-scale)</p></li><li><p>Manage collections and indexes</p></li><li><p>View cluster metrics</p></li><li><p>Manage cluster users and roles</p></li><li><p>Manage cluster backups</p></li></ul></td>
         <td><ul><li><p><a href="/reference/restful/collection-operations-v2">All collection operations</a></p></li><li><p><a href="/reference/restful/index-operations-v2">All index operations</a></p></li><li><p><a href="/reference/restful/partition-operations-v2">All partition operations</a></p></li><li><p><a href="/reference/restful/vector-operations-v2">All vector operations</a></p></li><li><p><a href="/reference/restful/alias-operations-v2">All alias operations</a></p></li><li><p><a href="/reference/restful/cluster-role-operations-v2">All role operations</a></p></li><li><p><a href="/reference/restful/cluster-user-operations-v2">All user operations</a></p></li></ul></td>
       </tr>
    </table>

- **Read-Write**: A Cluster Read-Write role has the privileges to view a cluster and manage all its resources (databases, collections).

    The following table lists the corresponding UI and API privileges of this role.

    <table>
       <tr>
         <th><p><strong>UI Privileges</strong></p></th>
         <th><p><strong>Data Plane RESTful API (V2) Privileges</strong></p></th>
       </tr>
       <tr>
         <td><ul><li><p>Manage collections and indexes</p></li><li><p>View cluster metrics</p></li><li><p>View cluster users and roles</p></li><li><p>View cluster backups</p></li></ul></td>
         <td><ul><li><p><a href="/reference/restful/collection-operations-v2">All collection operations</a></p></li><li><p><a href="/reference/restful/index-operations-v2">All index operations</a></p></li><li><p><a href="/reference/restful/partition-operations-v2">All partition operations</a></p></li><li><p><a href="/reference/restful/vector-operations-v2">All vector operations</a></p></li><li><p><a href="/reference/restful/alias-operations-v2">All alias operations</a></p></li></ul></td>
       </tr>
    </table>

- **Read-Only**: A Cluster Read-Only role has the privileges to view a cluster and its resources (databases, collections).

    The following table lists the corresponding UI and API privileges of this role.

    <table>
       <tr>
         <th><p><strong>UI Privileges</strong></p></th>
         <th><p><strong>Data Plane RESTful API (V2) Privileges</strong></p></th>
       </tr>
       <tr>
         <td><ul><li><p>View collections and indexes</p></li><li><p>View cluster metrics</p></li><li><p>View cluster users and roles</p></li><li><p>View cluster backups</p></li></ul></td>
         <td><ul><li><p>Part of collection operations</p><ul><li><p><a href="/reference/restful/describe-collection-v2">Describe Collection</a></p></li><li><p><a href="/reference/restful/get-collection-load-state-v2">Get Collection Load State</a></p></li><li><p><a href="/reference/restful/get-collection-stats-v2">Get Collection Stats</a></p></li><li><p><a href="/reference/restful/has-collection-v2">Has Collection</a></p></li><li><p><a href="/reference/restful/list-collections-v2">List Collections</a></p></li></ul></li><li><p>Part of index operations</p><ul><li><p><a href="/reference/restful/describe-index-v2">Describe Index</a></p></li><li><p><a href="/reference/restful/list-indexes-v2">List Indexes</a></p></li></ul></li><li><p>Part of partition operations</p><ul><li><p><a href="/reference/restful/get-partition-statistics-v2">Get Partition Statistics</a></p></li><li><p><a href="/reference/restful/has-partition-v2">Has Partition</a></p></li><li><p><a href="/reference/restful/list-partitions-v2">List Partitions</a></p></li></ul></li><li><p>Part of alias operations</p><ul><li><p><a href="/reference/restful/describe-alias-v2">Describe Alias</a></p></li><li><p><a href="/reference/restful/list-aliases-v2">List Aliases</a></p></li></ul></li></ul></td>
       </tr>
    </table>

## Custom cluster roles\{#custom-cluster-roles}

Custom roles provide the flexibility to grant tailored privileges at the cluster, database, and collection levels, unlike built-in roles which offer predefined access.

For collection-level access control, it is recommended to create custom roles.

<Admonition type="info" title="Notes">

This feature is exclusively available to Dedicated clusters.

Currently, Zilliz Cloud only supports creating custom roles with built-in privilege groups on the web console. If you need to create custom roles with specific privileges or custom privilege groups, please [create a support ticket](http://support.zilliz.com) first so that we can enable this feature for you. Once the feature is enabled, you can use the SDKs to [create custom privilege groups](./cluster-privileges#custom-privilege-groups).

</Admonition>

## Create a custom cluster role\{#create-a-custom-cluster-role}

<Procedures>

1. Navigate to the **Roles** tab of the target cluster. Click **+ Cluster Role**.

    ![The Roles tab lists built-in cluster roles and custom roles with the number of users granted to each.](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/5c2c5cdbf39f761740b5108208a43993c8a3ec9fceff5f6028164cf8670ce75e.png "The Roles tab lists built-in cluster roles and custom roles with the number of users granted to each.")

1. Enter the role name and description (optional).

1. Configure the privileges on the collection, database, and cluster level.  Select a built-in privilege group and then select the target resource.

    Zilliz Cloud provides 9 built-in privilege groups in total:

    - Collection Privilege Group: Admin (`COLL_ADMIN`), Read-Write (`COLL_RW`), Read-Only (`COLL_RO`)

    - Database Privilege Group: Admin (`DB_Admin`), Read-Write (`DB_RW`), Read-Only (`DB_RO`)

    - Cluster Privilege Group: Admin (`Cluster_Admin`), Read-Write (`Cluster_RW`), Read-Only (`Cluster_RO`)

    <Admonition type="info" title="Notes">

    The three levels of built-in privilege groups do not have a cascading relationship. Setting a built-in privilege group at the instance level does not automatically set permissions for all databases and collections under that instance. Privileges at the database and collection levels need to be set manually.

    </Admonition>

    For details about the specific privileges in each built-in privilege group, refer to [Privileges & Privilege Groups](./cluster-privileges#built-in-privilege-groups).

    ![The Create Cluster Role dialog pairs a built-in privilege group with a target resource such as a collection.](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/caf71af7b630cba1f43ee3dba649f9957ebed85bc66d9d84e59b93a47dcb4b26.png "The Create Cluster Role dialog pairs a built-in privilege group with a target resource such as a collection.")

1. Click **Create**. Each cluster can have up to 500 custom cluster roles.

</Procedures>

## Grant a role to a user\{#grant-a-role-to-a-user}

Once a cluster role is created, you can grant it to users. Navigate to the **Users** tab, grant the role either when you [create a new cluster user](./cluster-users#create-a-cluster-user) or when you [edit the role of an existing cluster user](./cluster-users#edit-the-role-or-desrciption-of-a-cluster-user).

![The User Role field in the Create Cluster User dialog offers built-in roles and custom cluster roles.](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/50a050ef4b38e1cead8f3de5fc765054728d018077e5f2ef91ee1159ac381869.png "The User Role field in the Create Cluster User dialog offers built-in roles and custom cluster roles.")

![The same User Role field appears when you edit an existing cluster user.](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/791a0a2470cfbc3e706c069b0433c145f91a07232fda7332ab160d0f387a4e61.png "The same User Role field appears when you edit an existing cluster user.")

## Revoke a role from a user\{#revoke-a-role-from-a-user}

When a cluster role is no longer fit for a user, you can revoke the role. Navigate to the **Users** tab, find the target user, and click [edit role](./cluster-users#edit-the-role-or-desrciption-of-a-cluster-user). Select a different role in the dialog box.

![Choosing a different role in the Edit User Role dialog changes what the cluster user can do.](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/791a0a2470cfbc3e706c069b0433c145f91a07232fda7332ab160d0f387a4e61.png "Choosing a different role in the Edit User Role dialog changes what the cluster user can do.")

## Edit a custom cluster role\{#edit-a-custom-cluster-role}

You can adjust the privileges of a custom cluster role. The adjustment will be applied to all users who are granted this role.

![A custom role's row menu offers Edit; Delete stays disabled while the role is still granted.](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/f654f10646980b343efa7f914b30fe466e61fea4a2cbb6ce6e64cde00cc4b5e4.png "A custom role's row menu offers Edit; Delete stays disabled while the role is still granted.")

<Procedures>

1. Navigate to your target cluster.

1. Switch to the **Roles** tab.

1. Click on **...** under **Actions**.

1. Click on **Edit**.

1. Adjust the role privileges and click on **Save**.

</Procedures>

## Delete a custom cluster role\{#delete-a-custom-cluster-role}

When a role is no longer necessary, you can delete a custom cluster role.

Roles that have been granted to users cannot be delete. You need to first identify the users who are granted the target role, and then assign them a different role.

![The Delete action in a custom role's row menu is available only when no user holds the role.](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/cc462dff6562f38e4ac97c61cd2c6874a77de1e022cc21d7a70b26675baddc0f.png "The Delete action in a custom role's row menu is available only when no user holds the role.")

![The Delete Cluster Role dialog asks you to type the role name before confirming.](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/70b73b790f0d2a20c9d3d6a0834e46df6462fa6f3ed6ce349261b8a06d9b8ec7.png "The Delete Cluster Role dialog asks you to type the role name before confirming.")

<Procedures>

1. Navigate to your target cluster.

1. Switch to the **Roles** tab.

1. Click on **...** under **Actions**.

1. Click on **Delete**.

1. Enter the role name and click on **Delete**.

</Procedures>
