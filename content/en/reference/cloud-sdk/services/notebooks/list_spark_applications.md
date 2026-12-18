---
title: "list_spark_applications() | Cloud"
slug: /cloud-sdk/services/notebooks/list_spark_applications
sidebar_label: "list_spark_applications()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Spark applications visible to the caller in a project and region (GET /v2/spark/applications). | Cloud"
sidebar_position: 244
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_spark_applications()

List Spark applications visible to the caller in a project and region (GET /v2/spark/applications).

## Request syntax\{#request-syntax}

```python
list_spark_applications(
    project_id: str | None = None,
    region_id: str | None = None,
    states: str | None = None,
    owner_type: str | None = None,
    notebook_id: str | None = None,
    search: str | None = None,
    submitted_by_me: bool | None = None,
    requested_after: str | None = None,
    requested_before: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/spark/applications`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **states** (*str | None*) -
- **owner_type** (*str | None*) -
- **notebook_id** (*str | None*) -
- **search** (*str | None*) -
- **submitted_by_me** (*bool | None*) -
- **requested_after** (*str | None*) -
- **requested_before** (*str | None*) -
- **after_id** (*int | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**ITERATION:** `iter_spark_applications(...)` walks every page of this operation — see [`iter_spark_applications()`](./iter_spark_applications.md).

**RETURN TYPE:**

*Any*
