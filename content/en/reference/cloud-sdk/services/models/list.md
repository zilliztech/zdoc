---
title: "list() | Cloud"
slug: /cloud-sdk/services/models/list
sidebar_label: "list()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List callable models on the project data plane (`GET /v2/model/models`). | Cloud"
sidebar_position: 387
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list()

List callable models on the project data plane (`GET /v2/model/models`).

## Request syntax\{#request-syntax}

```python
list(
    timeout: float | tuple[float, float] | None = None,
    headers: Mapping[str, str] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **headers** (*Mapping[str, str] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any]*
