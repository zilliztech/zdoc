---
title: "submit_pyspark() | Cloud"
slug: /cloud-sdk/services/spark/jobs/submit_pyspark
sidebar_label: "submit_pyspark()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Submit a PySpark batch job from a ``volume://<volume>/<path>.py`` URI or artifact mapping. | Cloud"
sidebar_position: 473
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# submit_pyspark()

Submit a PySpark batch job from a ``volume://<volume>/<path>.py`` URI or artifact mapping.

## Request syntax\{#request-syntax}

```python
submit_pyspark(
    artifact: str | Mapping[str, Any],
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **artifact** (*str | Mapping[str, Any]*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
