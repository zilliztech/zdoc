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
description: "Identity inspection helpers mounted at `client.auth`. | Cloud"
sidebar_position: 495
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# auth

Identity inspection helpers mounted at `client.auth`.

AuthClient exposes identity-inspection helpers at `client.auth`; its `whoami` method reports the caller's identity, API key type, and organization info.

## Client\{#client}

```python
zilliz_sdk.data.auth.AuthClient
```

- Client: `AuthClient` — `client.auth`
- Data plane

## Methods\{#methods}
- [`whoami()`](./auth/whoami.md)
