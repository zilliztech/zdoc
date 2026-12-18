---
title: "query_usage() | Cloud"
slug: /cloud-sdk/services/billing/usage/query_usage
sidebar_label: "query_usage()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Query Daily Usage (POST /v2/usage/query). | Cloud"
sidebar_position: 65
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# query_usage()

Query Daily Usage (POST /v2/usage/query).

## Request syntax\{#request-syntax}

```python
query_usage(
    start: str | None = None,
    end: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/usage/query`

**PARAMETERS:**

- **start** (*str | None*) -
- **end** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
