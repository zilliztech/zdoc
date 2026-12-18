---
title: "describe() | Cloud"
slug: /cloud-sdk/services/milvus/external_collections/describe
sidebar_label: "describe()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Describe the status of an external collection refresh job. | Cloud"
sidebar_position: 335
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# describe()

Describe the status of an external collection refresh job.

## Request syntax\{#request-syntax}

```python
describe(
    job_id: int,
    **options,
) -> Any
```

**PARAMETERS:**

- **job_id** (*int*) -

    **[REQUIRED]**
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
