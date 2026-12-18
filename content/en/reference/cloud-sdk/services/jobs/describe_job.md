---
title: "describe_job() | Cloud"
slug: /cloud-sdk/services/jobs/describe_job
sidebar_label: "describe_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Describe Job (GET /v2/jobs/\\{JOB_ID\\}). | Cloud"
sidebar_position: 122
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# describe_job()

Describe Job (GET /v2/jobs/\{JOB_ID\}).

## Request syntax\{#request-syntax}

```python
describe_job(
    job_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/jobs/{JOB_ID}`

**PARAMETERS:**

- **job_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
