---
title: "iter_spark_history_details() | Cloud"
slug: /cloud-sdk/services/notebooks/iter_spark_history_details
sidebar_label: "iter_spark_history_details()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from get_spark_history_details across pages. | Cloud"
sidebar_position: 229
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_spark_history_details()

Iterate all items from get_spark_history_details across pages.

## Request syntax\{#request-syntax}

```python
iter_spark_history_details(
    notebook_id: str,
    execution_id: str,
    kind: str,
    cell_execution_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    object_key: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **execution_id** (*str*) -

    **[REQUIRED]**
- **kind** (*str*) -

    **[REQUIRED]**
- **cell_execution_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **object_key** (*str | None*) -
- **after_id** (*int | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
