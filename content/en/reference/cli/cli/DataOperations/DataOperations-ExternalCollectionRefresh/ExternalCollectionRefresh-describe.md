---
title: "describe | Cloud"
slug: /cli/cli/ExternalCollectionRefresh-describe
sidebar_label: "describe"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "This operation gets the status of a single external-collection refresh job. | Cloud"
sidebar_position: 1
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# describe

This operation gets the status of a single external-collection refresh job.

## Description\{#description}

Gets the current status and details for one external-collection refresh job. Pass the `jobId` returned by `zilliz external-collection refresh trigger`. A refresh job transitions from `RefreshInProgress` to `RefreshCompleted` or `RefreshFailed`.

## Synopsis\{#synopsis}

```bash
zilliz external-collection refresh describe
--job-id <value>
```

## Options\{#options}

- **--job-id** (*integer*) -

    **[REQUIRED]**

    Specifies the refresh job ID, returned by trigger.

## Example\{#example}

```bash
zilliz -o json external-collection refresh describe --job-id 123456

# Example output
# {
#   "jobId": 123456,
#   "state": "RefreshInProgress"
# }
```