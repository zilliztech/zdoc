---
title: "credentials | Cloud"
slug: /cloud-sdk/services/models/credentials
sidebar_label: "credentials"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于模型凭证的区域级、项目范围客户端（`client.models.credentials`）。 | Cloud"
sidebar_position: 392
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# credentials

用于模型凭证的区域级、项目范围客户端（`client.models.credentials`）。

使用 `client.models.credentials` 处理作用域限定为单个区域和项目的模型凭据。此服务由 `zilliz_sdk.data.models` 模块中的 `ModelCredentialsClient` 实现。

## 客户端\{#client}

```python
zilliz_sdk.data.models.ModelCredentialsClient
```

- 客户端: `ModelCredentialsClient` — `client.models.credentials`
- 数据面

## 方法\{#methods}
- [`create()`](./credentials/create.md)
- [`delete()`](./credentials/delete.md)
- [`list()`](./credentials/list.md)
- [`update()`](./credentials/update.md)
