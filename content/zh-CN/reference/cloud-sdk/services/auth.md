---
title: "auth | Cloud"
slug: /cloud-sdk/services/auth
sidebar_label: "auth"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "挂载在 `client.auth` 下的身份信息检查辅助方法。 | Cloud"
sidebar_position: 495
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# auth

挂载在 `client.auth` 下的身份信息检查辅助方法。

AuthClient 在 `client.auth` 提供身份检查辅助方法；其 `whoami` 方法报告调用方身份、API 密钥类型和组织信息。

## 客户端\{#client}

```python
zilliz_sdk.data.auth.AuthClient
```

- 客户端: `AuthClient` — `client.auth`
- 数据面

## 方法\{#methods}
- [`whoami()`](./auth/whoami.md)
