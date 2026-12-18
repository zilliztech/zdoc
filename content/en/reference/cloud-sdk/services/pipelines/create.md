---
title: "create() | Cloud"
slug: /cloud-sdk/services/pipelines/create
sidebar_label: "create()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a Pipeline pinned to a live Notebook and a saved immutable HISTORY version. | Cloud"
sidebar_position: 272
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create()

Create a Pipeline pinned to a live Notebook and a saved immutable HISTORY version.

Each run uses the timeout in effect when submitted (1 to 1440 minutes, default 60).
Queue time is excluded.

## Request syntax\{#request-syntax}

```python
create(
    name: str,
    notebook_id: str,
    notebook_version_id: str,
    run_timeout_minutes: int | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **name** (*str*) -

    **[REQUIRED]**
- **notebook_id** (*str*) -

    **[REQUIRED]**
- **notebook_version_id** (*str*) -

    **[REQUIRED]**
- **run_timeout_minutes** (*int | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
