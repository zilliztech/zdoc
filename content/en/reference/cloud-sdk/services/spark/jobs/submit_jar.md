---
title: "submit_jar() | Cloud"
slug: /cloud-sdk/services/spark/jobs/submit_jar
sidebar_label: "submit_jar()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Submit a Spark JAR batch job from a ``volume://<volume>/<path>.jar`` URI or artifact mapping. | Cloud"
sidebar_position: 471
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# submit_jar()

Submit a Spark JAR batch job from a ``volume://<volume>/<path>.jar`` URI or artifact mapping.

## Request syntax\{#request-syntax}

```python
submit_jar(
    artifact: str | Mapping[str, Any],
    main_class: str,
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **artifact** (*str | Mapping[str, Any]*) -

    **[REQUIRED]**
- **main_class** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
