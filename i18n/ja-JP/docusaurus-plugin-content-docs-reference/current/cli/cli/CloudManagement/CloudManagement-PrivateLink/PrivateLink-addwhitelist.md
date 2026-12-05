---
title: "add-whitelist | Cloud"
slug: /cli/cli/PrivateLink-addwhitelist
sidebar_label: "add-whitelist"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "この操作は、PrivateLink エンドポイントのホワイトリストにリージョンを追加します。 | Cloud"
sidebar_position: 1
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# add-whitelist

この操作は、PrivateLink エンドポイントのホワイトリストにリージョンを追加します。

## Synopsis\{#synopsis}

```bash
zilliz privatelink add-whitelist [OPTIONS]
```

## Options\{#options}

- **--project-id** (*string*) -

    **[必須]**

    Project ID。

- **--region-id** (*string*) -

    **[必須]**

    ホワイトリストに追加するクラウドリージョン。

## Example\{#example}

```bash
zilliz privatelink add-whitelist --project-id proj-xxxx --region-id aws-us-east-1
```