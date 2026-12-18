---
title: "create_notebook_secret() | Cloud"
slug: /cloud-sdk/services/notebooks/create_notebook_secret
sidebar_label: "create_notebook_secret()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create an encrypted project-scoped Secret (value is write-only) (POST /v2/notebooks/secrets). | Cloud"
sidebar_position: 181
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_notebook_secret()

Create an encrypted project-scoped Secret (value is write-only) (POST /v2/notebooks/secrets).

## Request syntax\{#request-syntax}

```python
create_notebook_secret(
    project_id: str | None = None,
    region_id: str | None = None,
    name: str | None = None,
    value: str | None = None,
    description: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/notebooks/secrets`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **name** (*str | None*) -
- **value** (*str | None*) -
- **description** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
