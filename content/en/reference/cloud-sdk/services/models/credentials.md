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
description: "Regional, project-scoped client for model credentials (`client.models.credentials`). | Cloud"
sidebar_position: 392
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# credentials

Regional, project-scoped client for model credentials (`client.models.credentials`).

Use `client.models.credentials` to work with model credentials that are scoped to a single region and project. This service is implemented by `ModelCredentialsClient` in the `zilliz_sdk.data.models` module.

## Client\{#client}

```python
zilliz_sdk.data.models.ModelCredentialsClient
```

- Client: `ModelCredentialsClient` — `client.models.credentials`
- Data plane

## Methods\{#methods}
- [`create()`](./credentials/create.md)
- [`delete()`](./credentials/delete.md)
- [`list()`](./credentials/list.md)
- [`update()`](./credentials/update.md)
