---
title: "delete | Cloud"
slug: /cli/cli/StorageIntegration-delete
sidebar_label: "delete"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "This operation deletes a storage integration by ID. Use it when an external bucket credential should no longer be available to Zilliz Cloud. | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# delete

This operation deletes a storage integration by ID. Use it when an external bucket credential should no longer be available to Zilliz Cloud.

## Synopsis\{#synopsis}

```bash
zilliz storage-integration delete --integration-id <string>
```

## Options\{#options}

- **--integration-id** (*string*) -

    **[REQUIRED]**

    Specifies the storage integration ID.

## Example\{#example}

```bash
zilliz storage-integration delete --integration-id int-xxxxxxxx
```