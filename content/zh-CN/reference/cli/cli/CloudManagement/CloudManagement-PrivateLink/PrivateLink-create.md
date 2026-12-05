---
title: "create | Cloud"
slug: /cli/cli/PrivateLink-create
sidebar_label: "create"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "此操作会创建一个 PrivateLink Endpoint。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# create

此操作会创建一个 PrivateLink Endpoint。

## 概要\{#synopsis}

```bash
zilliz privatelink create [OPTIONS]
```

## 选项\{#options}

- **--project-id** (*string*) -

    **[必需]**

    **[必填]**

    项目 ID。

- **--region-id** (*string*) -

    **[必需]**

    **[必填]**

    Cloud 区域。

- **--endpoint-id** (*string*) -

    **[必需]**

    **[必填]**

    VPC Endpoint ID（例如 vpce-xxxx）。

- **--gcp-project-id** (*string*) -

    GCP 项目 ID（仅 GCP）。

## 示例\{#example}

```bash
zilliz privatelink create --project-id proj-xxxx --region-id aws-us-east-1 --endpoint-id vpce-xxxx
```