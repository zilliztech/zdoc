---
title: "list-services | Cloud"
slug: /cli/cli/PrivateLink-listservices
sidebar_label: "list-services"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "この操作は利用可能な PrivateLink エンドポイントサービスを一覧表示します。 | Cloud"
sidebar_position: 5
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# list-services

この操作は利用可能な PrivateLink エンドポイントサービスを一覧表示します。

## Synopsis\{#synopsis}

```bash
zilliz privatelink list-services [OPTIONS]
```

## Options\{#options}

- **--region-id** (*string*) -

    クラウドリージョンでフィルタリングします。

## Example\{#example}

```bash
zilliz privatelink list-services
zilliz privatelink list-services --region-id aws-us-east-1
```