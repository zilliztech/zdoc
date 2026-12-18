---
title: "validate_customer_managed_encryption_key() | Cloud"
slug: /cloud-sdk/services/customer_managed_encryption_key_operations/validate_customer_managed_encryption_key
sidebar_label: "validate_customer_managed_encryption_key()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Validate Customer Managed Encryption Key Configuration (POST /v2/customerManagedEncryptionKeys/validate). | Cloud"
sidebar_position: 101
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# validate_customer_managed_encryption_key()

Validate Customer Managed Encryption Key Configuration (POST /v2/customerManagedEncryptionKeys/validate).

## Request syntax\{#request-syntax}

```python
validate_customer_managed_encryption_key(
    project_id: str,
    region_id: str,
    key_identifier: str,
    external_cred: Mapping[str, Any],
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/customerManagedEncryptionKeys/validate`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **region_id** (*str*) -

    **[REQUIRED]**
- **key_identifier** (*str*) -

    **[REQUIRED]**
- **external_cred** (*Mapping[str, Any]*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
