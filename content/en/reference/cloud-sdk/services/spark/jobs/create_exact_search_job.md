---
title: "create_exact_search_job() | Cloud"
slug: /cloud-sdk/services/spark/jobs/create_exact_search_job
sidebar_label: "create_exact_search_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Exact Search Job (POST /v2/projects/\\{projectId\\}/jobs/exactSearch). | Cloud"
sidebar_position: 450
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_exact_search_job()

Create Exact Search Job (POST /v2/projects/\{projectId\}/jobs/exactSearch).

## Request syntax\{#request-syntax}

```python
create_exact_search_job(
    project_id: str,
    region_id: str,
    input: Mapping[str, Any],
    output: Mapping[str, Any],
    query: Mapping[str, Any],
    idempotency_key: str | None = None,
    description: str | None = None,
    resource_size: str | None = None,
    timeout_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/exactSearch`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **region_id** (*str*) -

    **[REQUIRED]**
- **input** (*Mapping[str, Any]*) -

    **[REQUIRED]**
- **output** (*Mapping[str, Any]*) -

    **[REQUIRED]**
- **query** (*Mapping[str, Any]*) -

    **[REQUIRED]**
- **idempotency_key** (*str | None*) -
- **description** (*str | None*) -
- **resource_size** (*str | None*) -
- **timeout_seconds** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
