---
title: "Databases in Vector Lakebase | Cloud"
slug: /vector-lakebase-database
sidebar_label: "Databases in Vector Lakebase"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "A database for Vector Lakebase search is a project-level database managed by Zilliz Cloud. It is not tied to a vector database. Use this page to create, view, and drop databases through a project endpoint. | Cloud"
type: origin
token: KTWtw4V6SiTpDMkeGMQc8lChn8b
sidebar_position: 3
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# Databases in Vector Lakebase

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

This feature is available only with the Enterprise plan or higher.

</FeatureNote>

A database for Vector Lakebase search is a project-level database managed by Zilliz Cloud. It is not tied to a vector database. Use this page to create, view, and drop databases through a project endpoint.

<Admonition type="info" title="Notes">

This page is for project-level databases used by Vector Lakebase search. For databases hosted by vector databases, see [Database in Vector Databases](./database). For a comparison of database models, see [Database Explained](./database-concept).

</Admonition>

## Before you begin\{#before-you-begin}

Ensure that:

- You have **Project Admin** access. For details about the roles and permissions, see [Manage Platform Users](./manage-platform-users#project-users).

- You have the project endpoint, for example `https://{project-id}.{region}.api.zillizcloud.com`.

- You have an API key with access to the project.

You can create up to 100 databases for Vector Lakebase search in each project.

## Supported operations\{#supported-operations}

| Operation | Supported |
| --- | --- |
| Create/drop database | Yes |
| Create/drop collection | Yes |
| Load/release collection | No need |
| Search/query | Yes |
| Import | Yes |
| Insert/upsert/delete | No |

All collections, including managed collections and external collections, in an vector lakebase database do not support dropping indexes.

## Create database\{#create-database}

This database is a project-level resource shared by the Compute Clusters in the project.

```bash
curl --request POST \
  --url "YOUR_PROJECT_ENDPOINT/v2/vectordb/databases/create" \
  --header "Authorization: Bearer YOUR_API_KEY" \
  --header "Content-Type: application/json" \
  --data '{
    "dbName": "my_database"
  }'
```

You can also create a database from the Zilliz Cloud console:

<Procedures>

1. Navigate to your project.

1. Click **Vector Lakebase**.

1. Click **Databases**.

1. Click **Create Database**.

1. Enter a database name.

1. Click **Create**.

</Procedures>

## View databases\{#view-databases}

```bash
curl --request POST \
  --url "YOUR_PROJECT_ENDPOINT/v2/vectordb/databases/list" \
  --header "Authorization: Bearer YOUR_API_KEY" \
  --header "Content-Type: application/json" \
  --data '{}'
```

To view databases in the Zilliz Cloud console, navigate to your project, click **Vector Lakebase**, and then click **Databases**.

## Drop database\{#drop-database}

<Admonition type="danger" title="Danger">

Once you drop a database, it is removed immediately and cannot be recovered. This action cannot be undone.

</Admonition>

Before dropping a database, drop all collections in the database first.

```bash
curl --request POST \
  --url "YOUR_PROJECT_ENDPOINT/v2/vectordb/databases/drop" \
  --header "Authorization: Bearer YOUR_API_KEY" \
  --header "Content-Type: application/json" \
  --data '{
    "dbName": "my_database"
  }'
```

To drop a database from the Zilliz Cloud console, navigate to your project, click **Vector Lakebase**, click **Databases**, and drop the target database.

## Next steps\{#next-steps}

- [Database Explained](./database-concept)

- [Database in Vector Databases](./database)

