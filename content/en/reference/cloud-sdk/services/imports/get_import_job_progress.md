---
title: "get_import_job_progress() | Cloud"
slug: /cloud-sdk/services/imports/get_import_job_progress
sidebar_label: "get_import_job_progress()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Get Import Job Progress (POST /v2/vectordb/jobs/import/describe). | Cloud"
sidebar_position: 118
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_import_job_progress()

Get Import Job Progress (POST /v2/vectordb/jobs/import/describe).

## Request syntax\{#request-syntax}

```python
get_import_job_progress(
    job_id: str,
    cluster_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/vectordb/jobs/import/describe`

**PARAMETERS:**

- **job_id** (*str*) -

    **[REQUIRED]**
- **cluster_id** (*str | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
