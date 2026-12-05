---
title: "delete | Cloud"
slug: /cli/cli/OnDemandCluster-delete
sidebar_label: "delete"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "This operation deletes an on-demand cluster. | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# delete

This operation deletes an on-demand cluster.

## Synopsis\{#synopsis}

```bash
zilliz on-demand-cluster delete [OPTIONS]
```

## Options\{#options}

- **--cluster-id** (*string*) -

    **[REQUIRED]**

    On-demand cluster ID to delete.

## Example\{#example}

```bash
zilliz on-demand-cluster delete --cluster-id in-xxxxxxxxxxxx
```