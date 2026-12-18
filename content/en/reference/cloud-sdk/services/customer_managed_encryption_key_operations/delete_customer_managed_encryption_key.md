---
title: "delete_customer_managed_encryption_key() | Cloud"
slug: /cloud-sdk/services/customer_managed_encryption_key_operations/delete_customer_managed_encryption_key
sidebar_label: "delete_customer_managed_encryption_key()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Delete Customer Managed Encryption Key Configuration (DELETE /v2/customerManagedEncryptionKeys/\\{integrationId\\}). | Cloud"
sidebar_position: 96
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete_customer_managed_encryption_key()

Delete Customer Managed Encryption Key Configuration (DELETE /v2/customerManagedEncryptionKeys/\{integrationId\}).

## Request syntax\{#request-syntax}

```python
delete_customer_managed_encryption_key(
    integration_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/customerManagedEncryptionKeys/{integrationId}`

**PARAMETERS:**

- **integration_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
