---
title: "Databases in Lake-Search | Cloud"
slug: /lake-search-database
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "A database for Search in Lake-Search is a project-level database managed by Zilliz Cloud. It is not tied to a vector database. Use this page to create, view, and drop databases through a project endpoint. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-lake-search-database
sidebar_label: "Databases in Lake-Search"
sidebar_position: 82
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/lake-search-database/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Databases in Lake-Search

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

This feature is available only with the Enterprise plan or higher.

</FeatureNote>

A database for Search in Lake-Search is a project-level database managed by Zilliz Cloud. It is not tied to a vector database. Use this page to create, view, and drop databases through a project endpoint.

<Admonition type="info" title="Notes">

This page is for project-level databases used by Search in Lake-Search. For databases hosted by vector databases, see [Database in Serving Clusters](./database). For a comparison of database models, see [Database Explained](./database-concept).

</Admonition>

## Before you begin\{#before-you-begin}

Ensure that:

- You have **Project Admin** access. For details about the roles and permissions, see [Manage Platform Users](./manage-platform-users#project-users).

- You have the project endpoint, for example `https://{project-id}.{region}.api.zillizcloud.com`.

- You have an API key with access to the project.

You can create up to 100 databases for Search in Lake-Search in each project.

## Supported operations\{#supported-operations}

| Operation | Supported |
| --- | --- |
| Create/drop database | Yes |
| Create/drop collection | Yes |
| Load/release collection | No need |
| Search/query | Yes |
| Import | Yes |
| Insert/upsert/delete | No |

All collections, including managed collections and external collections, in a Lake-Search database do not support dropping indexes.

## Create database\{#create-database}

This database is a project-level resource shared by the Lake-Search clusters in the project.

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

1. Click **Lake-Search**.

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

To view databases in the Zilliz Cloud console, navigate to your project, click **Lake-Search**, and then click **Databases**.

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

To drop a database from the Zilliz Cloud console, navigate to your project, click **Lake-Search**, click **Databases**, and drop the target database.

## Next steps\{#next-steps}

- [Database Explained](./database-concept)

- [Database in Serving Clusters](./database)
