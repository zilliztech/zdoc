---
title: "list_notebook_secrets() | Cloud"
slug: /cloud-sdk/services/notebooks/list_notebook_secrets
sidebar_label: "list_notebook_secrets()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List encrypted Secret metadata in a project and region (values are never returned) (GET /v2/notebooks/secrets). | Cloud"
sidebar_position: 233
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_notebook_secrets()

List encrypted Secret metadata in a project and region (values are never returned) (GET /v2/notebooks/secrets).

## Request syntax\{#request-syntax}

```python
list_notebook_secrets(
    project_id: str | None = None,
    region_id: str | None = None,
    after_id: str | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/secrets`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **after_id** (*str | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**ITERATION:** `iter_notebook_secrets(...)` walks every page of this operation — see [`iter_notebook_secrets()`](./iter_notebook_secrets.md).

**RETURN TYPE:**

*Any*
