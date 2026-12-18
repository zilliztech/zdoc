---
title: "get_spark_job_logs() | Cloud"
slug: /cloud-sdk/services/spark/jobs/get_spark_job_logs
sidebar_label: "get_spark_job_logs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Get Spark Job Logs (GET /v2/projects/\\{projectId\\}/jobs/\\{jobId\\}/logs). | Cloud"
sidebar_position: 461
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_spark_job_logs()

Get Spark Job Logs (GET /v2/projects/\{projectId\}/jobs/\{jobId\}/logs).

## Request syntax\{#request-syntax}

```python
get_spark_job_logs(
    project_id: str,
    job_id: str,
    start: int | None = None,
    end: int | None = None,
    keyword: str | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/projects/{projectId}/jobs/{jobId}/logs`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **job_id** (*str*) -

    **[REQUIRED]**
- **start** (*int | None*) -
- **end** (*int | None*) -
- **keyword** (*str | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
