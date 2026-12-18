---
title: "cancel() | Cloud"
slug: /cloud-sdk/services/spark/jobs/cancel
sidebar_label: "cancel()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Cancel a running Spark batch job by ID. | Cloud"
sidebar_position: 448
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# cancel()

Cancel a running Spark batch job by ID.

## Request syntax\{#request-syntax}

```python
cancel(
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
