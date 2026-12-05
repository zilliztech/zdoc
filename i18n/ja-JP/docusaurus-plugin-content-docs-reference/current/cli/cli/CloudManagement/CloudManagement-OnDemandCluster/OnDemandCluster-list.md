---
title: "list | Cloud"
slug: /cli/cli/OnDemandCluster-list
sidebar_label: "list"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "This operation lists on-demand クラスター in a project/region. | Cloud"
sidebar_position: 4
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# list

This operation lists on-demand クラスター in a project/region.

## Description\{#description}

プロジェクトおよびリージョン内のオンデマンドクラスターを、クラスターのステータスと CU サイズを含めて一覧表示します。

## Synopsis\{#synopsis}

```bash
zilliz on-demand-cluster list
--project-id <value>
--region-id <value>
```

## Options\{#options}

- **--project-id** (*string*) -

    **[必須]**

    プロジェクト ID。

- **--region-id** (*string*) -

    **[必須]**

    クラウドリージョン（例: aws-us-west-2）。

## Example\{#example}

```bash
zilliz -o json on-demand-cluster list --project-id proj-xxxx --region-id aws-us-west-2

# Example output
# {
#   "count": 2,
#   "onDemandClusters": [
#     {
#       "clusterId": "in07-xxxxxxxxxxxxxxx",
#       "clusterName": "c8_60",
#       "status": "RUNNING",
#       "cuSize": 8,
#       "projectId": "proj-xxxx",
#       "regionId": "aws-us-west-2"
#     },
#     {
#       "clusterId": "in07-yyyyyyyyyyyyyyy",
#       "clusterName": "e2e",
#       "status": "SUSPENDED",
#       "cuSize": 8,
#       "projectId": "proj-xxxx",
#       "regionId": "aws-us-west-2"
#     }
#   ]
# }

# A cluster can also temporarily report SUSPENDING while it is being suspended.
```