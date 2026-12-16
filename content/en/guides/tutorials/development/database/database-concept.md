---
title: "Database Explained | Cloud"
slug: /database-concept
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "A database is a logical container for collections within a project. It helps you organize data for different applications, tenants, or environments while keeping collection names and operations scoped to the database you choose. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-database-concept
sidebar_label: "Database Explained"
sidebar_position: 31
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/database-concept/source.md"

---

import Admonition from '@theme/Admonition';

# Database Explained

A database is a logical container for collections within a project. It helps you organize data for different applications, tenants, or environments while keeping collection names and operations scoped to the database you choose.

Zilliz Cloud uses two database models:

- **Database in vector databases**: A database hosted by a Dedicated vector database. It supports schema management, data writes, deletes, search, query, and other collection operations through the vector database endpoint.

- **Database for Search in Lake-Search**: A project-level database managed by Zilliz Cloud. It is independent of vector databases and is queried through a project endpoint with Lake-Search.

<Admonition type="info" title="Note">

This page explains the database models. To create and manage databases, see [Database in Serving Clusters](./database) and [Database for Search in Lake-Search](./lake-search-database).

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

## Database for Search in Lake-Search\{#database-for-search-in-lake-search}

A database for Search in Lake-Search is a project-level database managed by Zilliz Cloud. It is not tied to a vector database. You use a project endpoint and specify Lake-Search when you search or query data in this database.

This model supports database and collection management, import, search, and query. It does not support insert, upsert, or delete operations.

Use this model for large-scale datasets that are queried less frequently or searched with bursty workloads.

```plaintext
Project
├── Serving Cluster
│   └── Database (default)
│       ├── Collection_01
│       └── Collection_02
└── Databases for Lake-Search
    ├── Database
    │   └── External_Collection_01
    └── Database
        └── Managed_Collection_01
```

## Comparison\{#comparison}

|  | **Database in Serving Clusters** | **Database for Search in Lake-Search** |
| --- | --- | --- |
| Best for | Production workloads that require always-on, low-latency access to data. | Large-scale datasets with bursty searches and queries. |
| Hosted on | A vector database | Platform-managed project resources |
| Endpoint | Serving cluster endpoint | Project endpoint |
| Compute resource | Hosting vector database | Specified Lake-Search |
| Create/drop database | Yes | Yes |
| Create/drop collection | Yes | Yes |
| Load/release collection | Yes | No need |
| Insert/upsert/delete | Yes | No |
| Import | Yes | Yes |
| Search and query | Yes | Yes |
| Lifecycle | Tied to the vector database | Independent of vector databases |

## Next steps\{#next-steps}

- [Database in Serving Clusters](./database)

- [Database for Search in Lake-Search](./lake-search-database)
