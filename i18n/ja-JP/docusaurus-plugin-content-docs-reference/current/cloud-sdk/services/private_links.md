---
title: "private_links | Cloud"
slug: /cloud-sdk/services/private_links
sidebar_label: "private_links"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "プライベートリンク向けのグローバルコントロールプレーン操作。 | Cloud"
sidebar_position: 126
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# private_links

プライベートリンク向けのグローバルコントロールプレーン操作。

`GeneratedPrivateLinksClient` は、グローバルプレーン全体でプライベートリンクのコントロールプレーン操作を提供します。

その実装は `zilliz_sdk.control._generated.global_plane.private_links` モジュールにあります。

## Client\{#client}

```python
zilliz_sdk.control._generated.global_plane.private_links.GeneratedPrivateLinksClient
```

- Client: `GeneratedPrivateLinksClient` — `client.private_links`
- Global control plane

## Methods\{#methods}
- [`add_endpoint_whitelist()`](./private_links/add_endpoint_whitelist.md)
- [`create_endpoint()`](./private_links/create_endpoint.md)
- [`delete_endpoint()`](./private_links/delete_endpoint.md)
- [`iter_endpoint_services()`](./private_links/iter_endpoint_services.md)
- [`iter_endpoints()`](./private_links/iter_endpoints.md)
- [`list_endpoint_services()`](./private_links/list_endpoint_services.md)
- [`list_endpoints()`](./private_links/list_endpoints.md)
