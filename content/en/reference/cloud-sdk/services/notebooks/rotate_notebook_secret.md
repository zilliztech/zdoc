---
title: "rotate_notebook_secret() | Cloud"
slug: /cloud-sdk/services/notebooks/rotate_notebook_secret
sidebar_label: "rotate_notebook_secret()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Rotate an encrypted Secret value or update its description (PUT /v2/notebooks/secrets/\\{secretId\\}). | Cloud"
sidebar_position: 256
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# rotate_notebook_secret()

Rotate an encrypted Secret value or update its description (PUT /v2/notebooks/secrets/\{secretId\}).

## Request syntax\{#request-syntax}

```python
rotate_notebook_secret(
    secret_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    value: str | None = None,
    description: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `PUT /v2/notebooks/secrets/{secretId}`

**PARAMETERS:**

- **secret_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **value** (*str | None*) -
- **description** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
