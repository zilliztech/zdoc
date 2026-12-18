---
title: "prepare_customer_managed_encryption_key_authorization() | Cloud"
slug: /cloud-sdk/services/customer_managed_encryption_key_operations/prepare_customer_managed_encryption_key_authorization
sidebar_label: "prepare_customer_managed_encryption_key_authorization()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Prepare Customer Managed Encryption Key Authorization Materials (POST /v2/customerManagedEncryptionKeys/authorizationMaterials). | Cloud"
sidebar_position: 100
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# prepare_customer_managed_encryption_key_authorization()

Prepare Customer Managed Encryption Key Authorization Materials (POST /v2/customerManagedEncryptionKeys/authorizationMaterials).

## Request syntax\{#request-syntax}

```python
prepare_customer_managed_encryption_key_authorization(
    project_id: str,
    region_id: str,
    key_identifier: str | None = None,
    external_cred: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/customerManagedEncryptionKeys/authorizationMaterials`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **region_id** (*str*) -

    **[REQUIRED]**
- **key_identifier** (*str | None*) -
- **external_cred** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
