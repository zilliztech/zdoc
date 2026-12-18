---
title: "cancel_spark_job() | Cloud"
slug: /cloud-sdk/services/spark/jobs/cancel_spark_job
sidebar_label: "cancel_spark_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Cancel Spark Job (POST /v2/projects/\\{projectId\\}/jobs/\\{jobId\\}/cancel). | Cloud"
sidebar_position: 449
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# cancel_spark_job()

Cancel Spark Job (POST /v2/projects/\{projectId\}/jobs/\{jobId\}/cancel).

## Request syntax\{#request-syntax}

```python
cancel_spark_job(
    project_id: str,
    job_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/{jobId}/cancel`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **job_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
