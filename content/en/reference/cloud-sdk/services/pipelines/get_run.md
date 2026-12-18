---
title: "get_run() | Cloud"
slug: /cloud-sdk/services/pipelines/get_run
sidebar_label: "get_run()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read a Pipeline run and optionally poll until it reaches a terminal state. | Cloud"
sidebar_position: 285
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_run()

Read a Pipeline run and optionally poll until it reaches a terminal state.

## Request syntax\{#request-syntax}

```python
get_run(
    pipeline_id: str,
    run_id: str,
    wait: bool = False,
    poll_interval: float = 2,
    timeout: float | None = 600,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    request_timeout: float | tuple[float, float] | None = None,
) -> Any
```

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **run_id** (*str*) -

    **[REQUIRED]**
- **wait** (*bool*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **request_timeout** (*float | tuple[float, float] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
