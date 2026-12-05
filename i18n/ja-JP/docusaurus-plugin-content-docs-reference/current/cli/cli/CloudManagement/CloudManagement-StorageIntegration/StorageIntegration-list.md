---
title: "list | Cloud"
slug: /cli/cli/StorageIntegration-list
sidebar_label: "list"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "This operation lists external storage integrations so you can review integration IDs, names, status, regions, buckets, and server messages before using them with import or external コレクション workflows. | Cloud"
sidebar_position: 5
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# list

This operation lists external storage integrations so you can review integration IDs, names, status, regions, buckets, and server messages before using them with import or external コレクション workflows.

## Synopsis\{#synopsis}

```bash
zilliz storage-integration list [OPTIONS]
```

## Options\{#options}

- **--project-id** (*string*) -

    ストレージ統合をフィルタリングするために使用する project ID を指定します。

- **--page-size** (*integer*) -

    1 ページあたりに返す項目数を指定します。

- **--page** (*integer*) -

    返すページ番号を指定します。

## Example\{#example}

```bash
zilliz storage-integration list

zilliz storage-integration list --project-id proj-xxxx
```