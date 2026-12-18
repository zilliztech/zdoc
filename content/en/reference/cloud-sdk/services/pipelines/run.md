---
title: "run() | Cloud"
slug: /cloud-sdk/services/pipelines/run
sidebar_label: "run()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Trigger an on-demand offline run of a Pipeline and optionally wait until completion. | Cloud"
sidebar_position: 299
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# run()

Trigger an on-demand offline run of a Pipeline and optionally wait until completion.

## Request syntax\{#request-syntax}

```python
run(
    pipeline_id: str,
    params: Mapping[str, str] | None = None,
    idempotency_key: str | None = None,
    general_spec_id: str | None = None,
    wait: bool = False,
    poll_interval: float = 2,
    timeout: float | None = 600,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    request_timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **params** (*Mapping[str, str] | None*) -
- **idempotency_key** (*str | None*) -
- **general_spec_id** (*str | None*) -
- **wait** (*bool*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **request_timeout** (*float | tuple[float, float] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any]*
