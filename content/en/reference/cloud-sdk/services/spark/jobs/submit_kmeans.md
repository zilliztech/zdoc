---
title: "submit_kmeans() | Cloud"
slug: /cloud-sdk/services/spark/jobs/submit_kmeans
sidebar_label: "submit_kmeans()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Submit a managed Spark K-Means clustering job. | Cloud"
sidebar_position: 472
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# submit_kmeans()

Submit a managed Spark K-Means clustering job.

## Request syntax\{#request-syntax}

```python
submit_kmeans(
    metric: str,
    num_clusters: int,
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **metric** (*str*) -

    **[REQUIRED]**
- **num_clusters** (*int*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
