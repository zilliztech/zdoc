---
title: "create_serverless() | Cloud"
slug: /cloud-sdk/services/clusters/create_serverless
sidebar_label: "create_serverless()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Serverless Cluster (POST /v2/clusters/createServerless). | Cloud"
sidebar_position: 72
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_serverless()

Create Serverless Cluster (POST /v2/clusters/createServerless).

## Request syntax\{#request-syntax}

```python
create_serverless(
    region_id: str,
    cluster_name: str,
    project_id: str,
    description: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/createServerless`

**PARAMETERS:**

- **region_id** (*str*) -

    **[REQUIRED]**
- **cluster_name** (*str*) -

    **[REQUIRED]**
- **project_id** (*str*) -

    **[REQUIRED]**
- **description** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
