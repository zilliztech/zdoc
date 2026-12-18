---
title: "iter_groups() | Cloud"
slug: /cloud-sdk/services/acl/iter_groups
sidebar_label: "iter_groups()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all SCIM groups from list_groups across pages. | Cloud"
sidebar_position: 22
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_groups()

Iterate all SCIM groups from list_groups across pages.

## Request syntax\{#request-syntax}

```python
iter_groups(
    **kwargs,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
