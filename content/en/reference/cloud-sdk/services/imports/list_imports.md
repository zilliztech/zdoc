---
title: "list_imports() | Cloud"
slug: /cloud-sdk/services/imports/list_imports
sidebar_label: "list_imports()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Import Jobs (POST /v2/vectordb/jobs/import/list). | Cloud"
sidebar_position: 120
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_imports()

List Import Jobs (POST /v2/vectordb/jobs/import/list).

## Request syntax\{#request-syntax}

```python
list_imports(
    cluster_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    db_name: str | None = None,
    current_page: int | None = None,
    page_size: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/vectordb/jobs/import/list`

**PARAMETERS:**

- **cluster_id** (*str | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **db_name** (*str | None*) -
- **current_page** (*int | None*) -
- **page_size** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`records`, count=`count`

**ITERATION:** `iter_imports(...)` walks every page of this operation — see [`iter_imports()`](./iter_imports.md).

**RETURN TYPE:**

*Any*
