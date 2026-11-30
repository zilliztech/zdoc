---
title: "Database Explained | Cloud"
slug: /database-concept
sidebar_label: "Database Explained"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "A database is a logical container for collections within a project. It helps you organize data for different applications, tenants, or environments while keeping collection names and operations scoped to the database you choose. | Cloud"
type: origin
token: B7SFwbn76iUM06kkYzBcffE8nYf
sidebar_position: 1
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


# Database Explained

A database is a logical container for collections within a project. It helps you organize data for different applications, tenants, or environments while keeping collection names and operations scoped to the database you choose.

Zilliz Cloud uses two database models:

- **Database in vector databases**: A database hosted by a Dedicated vector database. It supports schema management, data writes, deletes, search, query, and other collection operations through the vector database endpoint.

- **Database for Vector Lakebase search**: A project-level database managed by Zilliz Cloud. It is independent of vector databases and is queried through a project endpoint with Vector Lakebase.

<Admonition type="info" title="Note">

This page explains the database models. To create and manage databases, see [Database in Vector Databases](./database) and [Database for Vector Lakebase Search](./vector-lakebase-database).

</Admonition>

## Database in vector databases\{#database-in-vector-databases}

A database in a vector database is created inside a specific Dedicated vector database. When a Dedicated cluster is created, a default database is created with it. You can create additional databases in the same vector database as needed.

Databases in vector databases are tied to the lifecycle of the hosting cluster:

- If the vector database is suspended, its databases and collections become unavailable until the cluster is resumed.

- If the vector database is dropped, its databases and collections are deleted as well.

Use this model for production workloads that need always-on, low-latency access to data.

```plaintext
Project
└── Serving Cluster
    ├── Database (default)
    │   ├── Collection_01
    │   └── Collection_02
    └── Database
        ├── Collection_03
        └── Collection_04
```

## Database for Vector Lakebase search\{#database-for-vector-lakebase-search}

A database for Vector Lakebase search is a project-level database managed by Zilliz Cloud. It is not tied to a vector database. You use a project endpoint and specify Vector Lakebase when you search or query data in this database.

This model supports database and collection management, import, search, and query. It does not support insert, upsert, or delete operations.

Use this model for large-scale datasets that are queried less frequently or searched with bursty workloads.

```plaintext
Project
├── Serving Cluster
│   └── Database (default)
│       ├── Collection_01
│       └── Collection_02
└── Databases for on-demand search
    ├── Database
    │   └── External_Collection_01
    └── Database
        └── Managed_Collection_01
```

## Comparison\{#comparison}

|  | **Database in Vector Databases** | **Database for Vector Lakebase Search** |
| --- | --- | --- |
| Best for | Production workloads that require always-on, low-latency access to data. | Large-scale datasets with bursty searches and queries. |
| Hosted on | A vector database | Platform-managed project resources |
| Endpoint | Serving cluster endpoint | Project endpoint |
| Compute resource | Hosting vector database | Specified Vector Lakebase |
| Create/drop database | Yes | Yes |
| Create/drop collection | Yes | Yes |
| Load/release collection | Yes | No need |
| Insert/upsert/delete | Yes | No |
| Import | Yes | Yes |
| Search and query | Yes | Yes |
| Lifecycle | Tied to the vector database | Independent of vector databases |

## Next steps\{#next-steps}

- [Database in Vector Databases](./database)

- [Database for Vector Lakebase Search](./vector-lakebase-database)

