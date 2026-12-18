---
title: "describe_spark_job() | Cloud"
slug: /cloud-sdk/services/spark/jobs/describe_spark_job
sidebar_label: "describe_spark_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Describe Spark Job (GET /v2/projects/\\{projectId\\}/jobs/\\{jobId\\}). | Cloud"
sidebar_position: 459
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# describe_spark_job()

Describe Spark Job (GET /v2/projects/\{projectId\}/jobs/\{jobId\}).

## Request syntax\{#request-syntax}

```python
describe_spark_job(
    project_id: str,
    job_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/projects/{projectId}/jobs/{jobId}`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **job_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
