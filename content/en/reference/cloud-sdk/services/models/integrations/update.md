---
title: "update() | Cloud"
slug: /cloud-sdk/services/models/integrations/update
sidebar_label: "update()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update Model Integration (PUT /v2/model-integrations/\\{integrationId\\}). | Cloud"
sidebar_position: 428
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update()

Update Model Integration (PUT /v2/model-integrations/\{integrationId\}).

## Request syntax\{#request-syntax}

```python
update(
    integration_id: str,
    name: str | None = None,
    description: str | None = None,
    config: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**PARAMETERS:**

- **integration_id** (*str*) -

    **[REQUIRED]**
- **name** (*str | None*) -
- **description** (*str | None*) -
- **config** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
