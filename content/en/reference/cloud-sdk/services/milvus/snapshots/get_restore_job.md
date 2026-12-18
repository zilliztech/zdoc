---
title: "get_restore_job() | Cloud"
slug: /cloud-sdk/services/milvus/snapshots/get_restore_job
sidebar_label: "get_restore_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Describe the state of a snapshot restore job. | Cloud"
sidebar_position: 362
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_restore_job()

Describe the state of a snapshot restore job.

## Request syntax\{#request-syntax}

```python
get_restore_job(
    job_id: int | str,
    **options,
) -> Any
```

**PARAMETERS:**

- **job_id** (*int | str*) -

    **[REQUIRED]**
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
