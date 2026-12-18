---
title: "iter_service_account_keys() | Cloud"
slug: /cloud-sdk/services/service_accounts/iter_service_account_keys
sidebar_label: "iter_service_account_keys()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from service_account_list_keys across pages. | Cloud"
sidebar_position: 146
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_service_account_keys()

Iterate all items from service_account_list_keys across pages.

## Request syntax\{#request-syntax}

```python
iter_service_account_keys(
    service_account_id: str,
    api_key_id: str | None = None,
    current_page: int | None = None,
    page_size: int | None = None,
    name: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **service_account_id** (*str*) -

    **[REQUIRED]**
- **api_key_id** (*str | None*) -
- **current_page** (*int | None*) -
- **page_size** (*int | None*) -
- **name** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
