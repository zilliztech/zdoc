---
title: "logs() | Cloud"
slug: /cloud-sdk/services/spark/jobs/logs
sidebar_label: "logs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read bounded driver/executor logs for a Spark batch job. | Cloud"
sidebar_position: 464
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# logs()

Read bounded driver/executor logs for a Spark batch job.

## Request syntax\{#request-syntax}

```python
logs(
    job_id: str,
    project_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **job_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
