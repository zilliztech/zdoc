---
title: "service_account_replace_access() | Cloud"
slug: /cloud-sdk/services/service_accounts/service_account_replace_access
sidebar_label: "service_account_replace_access()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Replace Service Account Access (PUT /v2/serviceAccounts/\\{serviceAccountId\\}/access). | Cloud"
sidebar_position: 160
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# service_account_replace_access()

Replace Service Account Access (PUT /v2/serviceAccounts/\{serviceAccountId\}/access).

## Request syntax\{#request-syntax}

```python
service_account_replace_access(
    service_account_id: str,
    org_role_id: str | None = None,
    project_assignments: list[Mapping[str, Any]] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PUT /v2/serviceAccounts/{serviceAccountId}/access`

**PARAMETERS:**

- **service_account_id** (*str*) -

    **[REQUIRED]**
- **org_role_id** (*str | None*) -
- **project_assignments** (*list[Mapping[str, Any]] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
