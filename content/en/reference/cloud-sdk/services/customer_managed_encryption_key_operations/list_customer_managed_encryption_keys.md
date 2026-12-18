---
title: "list_customer_managed_encryption_keys() | Cloud"
slug: /cloud-sdk/services/customer_managed_encryption_key_operations/list_customer_managed_encryption_keys
sidebar_label: "list_customer_managed_encryption_keys()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Customer Managed Encryption Keys (GET /v2/customerManagedEncryptionKeys). | Cloud"
sidebar_position: 99
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_customer_managed_encryption_keys()

List Customer Managed Encryption Keys (GET /v2/customerManagedEncryptionKeys).

## Request syntax\{#request-syntax}

```python
list_customer_managed_encryption_keys(
    project_id: str,
    current_page: int,
    page_size: int,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/customerManagedEncryptionKeys`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **current_page** (*int*) -

    **[REQUIRED]**
- **page_size** (*int*) -

    **[REQUIRED]**
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`customerManagedEncryptionKeys`, count=`count`

**ITERATION:** `iter_customer_managed_encryption_keys(...)` walks every page of this operation — see [`iter_customer_managed_encryption_keys()`](./iter_customer_managed_encryption_keys.md).

**RETURN TYPE:**

*Any*
