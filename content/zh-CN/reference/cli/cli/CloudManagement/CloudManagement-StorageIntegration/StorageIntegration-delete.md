---
title: "delete | Cloud"
slug: /cli/cli/StorageIntegration-delete
sidebar_label: "delete"
beta: false
added_since: v1.4.x
last_modified: false
deprecate_since: false
description: "此操作按 ID 删除存储集成。当外部存储桶凭证不应再对 Zilliz Cloud 可用时，请使用此操作。 | Cloud"
sidebar_position: 2
displayed_sidebar: cliSidebar
---

import Admonition from '@theme/Admonition';


# delete

此操作按 ID 删除存储集成。当外部存储桶凭证不应再对 Zilliz Cloud 可用时，请使用此操作。

## 概要\{#synopsis}

```bash
zilliz storage-integration delete --integration-id <string>
```

## 选项\{#options}

- **--integration-id** (*string*) -

    **[必需]**

    **[必填]**

    指定存储集成 ID。

## 示例\{#example}

```bash
zilliz storage-integration delete --integration-id int-xxxxxxxx
```