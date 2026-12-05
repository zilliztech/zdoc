---
title: "delete | Cloud"
slug: /cli/cli/PrivateLink-delete
sidebar_label: "delete"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "此操作会删除一个 PrivateLink Endpoint。 | Cloud"
sidebar_position: 3
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# delete

此操作会删除一个 PrivateLink Endpoint。

## 概要\{#synopsis}

```bash
zilliz privatelink delete [OPTIONS]
```

## 选项\{#options}

- **--project-id** (*string*) -

    **[必需]**

    项目 ID。

- **--endpoint-id** (*string*) -

    **[必需]**

    要删除的 Endpoint ID。

## 示例\{#example}

```bash
zilliz privatelink delete --project-id proj-xxxx --endpoint-id vpce-xxxx
```