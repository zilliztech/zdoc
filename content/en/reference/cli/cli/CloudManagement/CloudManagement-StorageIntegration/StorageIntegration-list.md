---
title: "list | Cloud"
slug: /cli/cli/StorageIntegration-list
sidebar_label: "list"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "This operation lists external storage integrations so you can review integration IDs, names, status, regions, buckets, and server messages before using them with import or external collection workflows. | Cloud"
sidebar_position: 5
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# list

This operation lists external storage integrations so you can review integration IDs, names, status, regions, buckets, and server messages before using them with import or external collection workflows.

## Synopsis\{#synopsis}

```bash
zilliz storage-integration list [OPTIONS]
```

## Options\{#options}

- **--project-id** (*string*) -

    Specifies the project ID used to filter storage integrations.

- **--page-size** (*integer*) -

    Specifies the number of items to return per page.

- **--page** (*integer*) -

    Specifies the page number to return.

## Example\{#example}

```bash
zilliz storage-integration list

zilliz storage-integration list --project-id proj-xxxx
```