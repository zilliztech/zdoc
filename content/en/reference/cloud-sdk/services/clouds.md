---
title: "clouds | Cloud"
slug: /cloud-sdk/services/clouds
sidebar_label: "clouds"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generated global control-plane operations for clouds. | Cloud"
sidebar_position: 5
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# clouds

Generated global control-plane operations for clouds.

## Client\{#client}
- Client: `GeneratedCloudsClient` — `client.clouds`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `list`\{#clouds-list}

List Cloud Providers (GET /v2/clouds).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/clouds`

```python
list(extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```
