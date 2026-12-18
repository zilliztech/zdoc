---
title: "create_spark_backfill_precheck_job() | Cloud"
slug: /cloud-sdk/services/spark/jobs/create_spark_backfill_precheck_job
sidebar_label: "create_spark_backfill_precheck_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Spark Backfill Precheck Job (POST /v2/projects/\\{projectId\\}/jobs/backfill/precheck). | Cloud"
sidebar_position: 453
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_spark_backfill_precheck_job()

Create Spark Backfill Precheck Job (POST /v2/projects/\{projectId\}/jobs/backfill/precheck).

## Request syntax\{#request-syntax}

```python
create_spark_backfill_precheck_job(
    project_id: str,
    idempotency_key: str | None = None,
    body: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/backfill/precheck`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **idempotency_key** (*str | None*) -
- **body** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
