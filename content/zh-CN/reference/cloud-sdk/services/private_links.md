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
description: "私有链接相关的全局控制平面操作。 | Cloud"
sidebar_position: 126
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# private_links

私有链接相关的全局控制平面操作。

`GeneratedPrivateLinksClient` 为全局平面中的私有链接提供控制平面操作。

其实现位于 `zilliz_sdk.control._generated.global_plane.private_links` 模块中。

## 客户端\{#client}

```python
zilliz_sdk.control._generated.global_plane.private_links.GeneratedPrivateLinksClient
```

- 客户端: `GeneratedPrivateLinksClient` — `client.private_links`
- 全局控制面

## 方法\{#methods}
- [`add_endpoint_whitelist()`](./private_links/add_endpoint_whitelist.md)
- [`create_endpoint()`](./private_links/create_endpoint.md)
- [`delete_endpoint()`](./private_links/delete_endpoint.md)
- [`iter_endpoint_services()`](./private_links/iter_endpoint_services.md)
- [`iter_endpoints()`](./private_links/iter_endpoints.md)
- [`list_endpoint_services()`](./private_links/list_endpoint_services.md)
- [`list_endpoints()`](./private_links/list_endpoints.md)
