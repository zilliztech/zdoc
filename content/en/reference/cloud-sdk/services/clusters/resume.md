---
title: "resume() | Cloud"
slug: /cloud-sdk/services/clusters/resume
sidebar_label: "resume()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Resume Cluster (POST /v2/clusters/\\{CLUSTER_ID\\}/resume). | Cloud"
sidebar_position: 89
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# resume()

Resume Cluster (POST /v2/clusters/\{CLUSTER_ID\}/resume).

## Request syntax\{#request-syntax}

```python
resume(
    cluster_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/resume`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
