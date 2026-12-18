---
title: "iter_group_members() | Cloud"
slug: /cloud-sdk/services/acl/iter_group_members
sidebar_label: "iter_group_members()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all members from list_group_members across pages. | Cloud"
sidebar_position: 21
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_group_members()

Iterate all members from list_group_members across pages.

## Request syntax\{#request-syntax}

```python
iter_group_members(
    group_id: str,
    **kwargs,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **group_id** (*str*) -

    **[REQUIRED]**
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
