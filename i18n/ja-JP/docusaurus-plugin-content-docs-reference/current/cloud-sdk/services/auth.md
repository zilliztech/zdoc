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
description: "`client.auth` にマウントされた ID 確認ヘルパー。 | Cloud"
sidebar_position: 495
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# auth

`client.auth` にマウントされた ID 確認ヘルパー。

AuthClient は `client.auth` で ID 確認ヘルパーを公開しています。`whoami` メソッドは呼び出し元の ID、API キーの種類、組織情報を報告します。

## Client\{#client}

```python
zilliz_sdk.data.auth.AuthClient
```

- Client: `AuthClient` — `client.auth`
- Data plane

## Methods\{#methods}
- [`whoami()`](./auth/whoami.md)
