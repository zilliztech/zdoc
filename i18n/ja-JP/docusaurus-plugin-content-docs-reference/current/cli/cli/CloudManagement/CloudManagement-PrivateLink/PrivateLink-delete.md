---
title: "delete | Cloud"
slug: /cli/cli/PrivateLink-delete
sidebar_label: "delete"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "この操作は PrivateLink エンドポイントを削除します。 | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# delete

この操作は PrivateLink エンドポイントを削除します。

## Synopsis\{#synopsis}

```bash
zilliz privatelink delete [OPTIONS]
```

## Options\{#options}

- **--project-id** (*string*) -

    **[必須]**

    プロジェクト ID。

- **--endpoint-id** (*string*) -

    **[必須]**

    削除するエンドポイント ID。

## Example\{#example}

```bash
zilliz privatelink delete --project-id proj-xxxx --endpoint-id vpce-xxxx
```