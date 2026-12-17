---
title: "regions | Cloud"
slug: /cloud-sdk/services/regions
sidebar_label: "regions"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generated global control-plane operations for regions. | Cloud"
sidebar_position: 14
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# regions

Generated global control-plane operations for regions.

## Client\{#client}
- Client: `GeneratedRegionsClient` — `client.regions`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `list`\{#regions-list}

List Cloud Regions (GET /v2/regions).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/regions`

```python
list(cloud_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cloud_id` | `str \| None` |  | `None` |
