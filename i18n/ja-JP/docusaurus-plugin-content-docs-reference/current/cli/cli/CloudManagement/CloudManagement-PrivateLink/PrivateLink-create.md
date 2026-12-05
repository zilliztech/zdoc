---
title: "create | Cloud"
slug: /cli/cli/PrivateLink-create
sidebar_label: "create"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "この操作は PrivateLink エンドポイントを作成します。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# create

この操作は PrivateLink エンドポイントを作成します。

## Synopsis\{#synopsis}

```bash
zilliz privatelink create [OPTIONS]
```

## Options\{#options}

- **--project-id** (*string*) -

    **[必須]**

    プロジェクト ID。

- **--region-id** (*string*) -

    **[必須]**

    クラウドリージョン。

- **--endpoint-id** (*string*) -

    **[必須]**

    VPC エンドポイント ID（例: vpce-xxxx）。

- **--gcp-project-id** (*string*) -

    GCP プロジェクト ID（GCP のみ）。

## Example\{#example}

```bash
zilliz privatelink create --project-id proj-xxxx --region-id aws-us-east-1 --endpoint-id vpce-xxxx
```