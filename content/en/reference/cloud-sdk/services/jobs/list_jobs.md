---
title: "list_jobs() | Cloud"
slug: /cloud-sdk/services/jobs/list_jobs
sidebar_label: "list_jobs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Jobs (GET /v2/jobs). | Cloud"
sidebar_position: 123
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_jobs()

List Jobs (GET /v2/jobs).

## Request syntax\{#request-syntax}

```python
list_jobs(
    region_id: str,
    type: str | None = None,
    page_token: str | None = None,
    page_size: int | None = None,
    status: str | None = None,
    created_after: str | None = None,
    created_before: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/jobs`

**PARAMETERS:**

- **region_id** (*str*) -

    **[REQUIRED]**
- **type** (*str | None*) -
- **page_token** (*str | None*) -
- **page_size** (*int | None*) -
- **status** (*str | None*) -
- **created_after** (*str | None*) -
- **created_before** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
