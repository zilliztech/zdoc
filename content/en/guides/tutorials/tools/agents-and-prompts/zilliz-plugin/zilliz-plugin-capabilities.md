---
title: "Zilliz Claude Code Plugin Capabilities | Cloud"
slug: /zilliz-plugin-capabilities
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "The Zilliz Plugin offers capabilities across various areas for managing Zilliz Cloud resources using natural language. In this guide, you will find the main features related to managing clusters and collections, as well as vector operations. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-zilliz-plugin-capabilities
sidebar_label: "Core Capabilities"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-plugin-capabilities/source.md"

---

# Zilliz Claude Code Plugin Capabilities

The Zilliz Plugin offers capabilities across various areas for managing Zilliz Cloud resources using natural language. In this guide, you will find the main features related to managing clusters and collections, as well as vector operations.

## Cluster Management\{#cluster-management}

**What you can do:**

- Create serverless or dedicated clusters

- Suspend and resume clusters

- Delete clusters

- Modify cluster configuration

- List and describe clusters

**Natural language examples:**

- "Create a serverless cluster in &lt;region&gt;"

- "Suspend my development cluster"

- "Show me all my clusters"

- "Resume the production cluster"

**Equivalent CLI:**

```bash
zilliz cluster create --name my-cluster --type serverless --region <region>
zilliz cluster suspend --cluster-id <id>
zilliz cluster list
zilliz cluster resume --cluster-id <id>
```

## Collection Management\{#collection-management}

**What you can do:**

- Create collections with custom schemas

- Load and release collections

- Rename and drop collections

- Get collection statistics

**Natural language examples:**

- "Create a collection called products with 768-dimension vectors"

- "Load the user_embeddings collection"

- "Show me stats for my collections"

**Equivalent CLI:**

```bash
zilliz collection create --name products --dimension 768
zilliz collection load --name user_embeddings
zilliz collection getstats --name products
```

## Vector Operations\{#vector-operations}

**What you can do:**

- Insert vectors

- Search for similar vectors

- Query with filters

- Delete vectors

- Upsert (insert or update)

**Natural language examples:**

- "Search for 10 similar items in products collection"

- "Insert these vectors into my collection"

- "Query users where age > 25"

- "Delete vectors with id in [1,2,3]"

**Equivalent CLI:**

```bash
zilliz vector search --collection products --limit 10
zilliz vector query --collection users --filter "age > 25"
zilliz vector delete --collection products --ids 1,2,3
```

For more capabilities, you can read the [Zilliz CLI reference](/reference/cli/cli/overview) docs.
