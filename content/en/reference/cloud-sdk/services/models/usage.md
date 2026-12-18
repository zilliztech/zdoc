---
title: "usage() | Cloud"
slug: /cloud-sdk/services/models/usage
sidebar_label: "usage()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read aggregated Model Gateway token and request usage (`GET /v2/models/usage`). | Cloud"
sidebar_position: 391
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# usage()

Read aggregated Model Gateway token and request usage (`GET /v2/models/usage`).

## Request syntax\{#request-syntax}

```python
usage(
    range: str | None = None,
    start_time: str | None = None,
    end_time: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **range** (*str | None*) -
- **start_time** (*str | None*) -
- **end_time** (*str | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
