---
title: "delete | Cloud"
slug: /cli/cli/PrivateLink-delete
sidebar_label: "delete"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "This operation deletes a PrivateLink endpoint. | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# delete

This operation deletes a PrivateLink endpoint.

## Synopsis\{#synopsis}

```bash
zilliz privatelink delete [OPTIONS]
```

## Options\{#options}

- **--project-id** (*string*) -

    **[REQUIRED]**

    Project ID.

- **--endpoint-id** (*string*) -

    **[REQUIRED]**

    Endpoint ID to delete.

## Example\{#example}

```bash
zilliz privatelink delete --project-id proj-xxxx --endpoint-id vpce-xxxx
```