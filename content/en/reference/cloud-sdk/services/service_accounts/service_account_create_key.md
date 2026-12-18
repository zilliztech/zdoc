---
title: "service_account_create_key() | Cloud"
slug: /cloud-sdk/services/service_accounts/service_account_create_key
sidebar_label: "service_account_create_key()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Service Account API Key (POST /v2/serviceAccounts/\\{serviceAccountId\\}/apiKeys). | Cloud"
sidebar_position: 150
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# service_account_create_key()

Create Service Account API Key (POST /v2/serviceAccounts/\{serviceAccountId\}/apiKeys).

## Request syntax\{#request-syntax}

```python
service_account_create_key(
    service_account_id: str,
    name: str,
    expire_days: int,
    description: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/serviceAccounts/{serviceAccountId}/apiKeys`

**PARAMETERS:**

- **service_account_id** (*str*) -

    **[REQUIRED]**
- **name** (*str*) -

    **[REQUIRED]**
- **expire_days** (*int*) -

    **[REQUIRED]**
- **description** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
