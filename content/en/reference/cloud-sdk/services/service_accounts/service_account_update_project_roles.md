---
title: "service_account_update_project_roles() | Cloud"
slug: /cloud-sdk/services/service_accounts/service_account_update_project_roles
sidebar_label: "service_account_update_project_roles()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update Service Account Project Roles (PATCH /v2/serviceAccounts/\\{serviceAccountId\\}/projectAssignments/\\{projectId\\}). | Cloud"
sidebar_position: 162
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# service_account_update_project_roles()

Update Service Account Project Roles (PATCH /v2/serviceAccounts/\{serviceAccountId\}/projectAssignments/\{projectId\}).

## Request syntax\{#request-syntax}

```python
service_account_update_project_roles(
    service_account_id: str,
    project_id: str,
    project_role_ids: list[str],
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/serviceAccounts/{serviceAccountId}/projectAssignments/{projectId}`

**PARAMETERS:**

- **service_account_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str*) -

    **[REQUIRED]**
- **project_role_ids** (*list[str]*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
