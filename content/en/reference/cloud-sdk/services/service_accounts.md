---
title: "service_accounts | Cloud"
slug: /cloud-sdk/services/service_accounts
sidebar_label: "service_accounts"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generated global control-plane operations for service_accounts. | Cloud"
sidebar_position: 15
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# service_accounts

Generated global control-plane operations for service_accounts.

## Client\{#client}
- Client: `GeneratedServiceAccountsClient` — `client.service_accounts`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `service_account_create_project`\{#service_accounts-service_account_create_project}

Create Project Service Account (POST /v2/project/\{projectId\}/serviceAccounts).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/project/{projectId}/serviceAccounts`

```python
service_account_create_project(project_id: str, name: str, description: str | None = None, project_role_ids: list[str] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `name` | `str` | Yes |  |
| `description` | `str \| None` |  | `None` |
| `project_role_ids` | `list[str] \| None` |  | `None` |

### `service_account_list`\{#service_accounts-service_account_list}

List Service Accounts (GET /v2/serviceAccounts).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/serviceAccounts`

```python
service_account_list(service_account_id: str | None = None, project_id: str | None = None, status: str | None = None, current_page: int | None = None, page_size: int | None = None, name: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `status` | `str \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`serviceAccounts`, count=`count`

### `iter_service_accounts`\{#service_accounts-iter_service_accounts}

Iterate all items from service_account_list across pages.

```python
iter_service_accounts(service_account_id: str | None = None, project_id: str | None = None, status: str | None = None, current_page: int | None = None, page_size: int | None = None, name: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `status` | `str \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |

### `service_account_create`\{#service_accounts-service_account_create}

Create Service Account (POST /v2/serviceAccounts).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/serviceAccounts`

```python
service_account_create(name: str, description: str | None = None, org_role_id: str | None = None, project_assignments: list[Mapping[str, Any]] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `name` | `str` | Yes |  |
| `description` | `str \| None` |  | `None` |
| `org_role_id` | `str \| None` |  | `None` |
| `project_assignments` | `list[Mapping[str, Any]] \| None` |  | `None` |

### `service_account_delete`\{#service_accounts-service_account_delete}

Delete Service Account (DELETE /v2/serviceAccounts/\{serviceAccountId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/serviceAccounts/{serviceAccountId}`

```python
service_account_delete(service_account_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str` | Yes |  |

### `service_account_get`\{#service_accounts-service_account_get}

Get Service Account (GET /v2/serviceAccounts/\{serviceAccountId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/serviceAccounts/{serviceAccountId}`

```python
service_account_get(service_account_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str` | Yes |  |

### `service_account_edit`\{#service_accounts-service_account_edit}

Update Service Account (PATCH /v2/serviceAccounts/\{serviceAccountId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/serviceAccounts/{serviceAccountId}`

```python
service_account_edit(service_account_id: str, name: str | None = None, description: str | None = None, status: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str` | Yes |  |
| `name` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `status` | `str \| None` |  | `None` |

### `service_account_replace_access`\{#service_accounts-service_account_replace_access}

Replace Service Account Access (PUT /v2/serviceAccounts/\{serviceAccountId\}/access).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PUT /v2/serviceAccounts/{serviceAccountId}/access`

```python
service_account_replace_access(service_account_id: str, org_role_id: str | None = None, project_assignments: list[Mapping[str, Any]] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str` | Yes |  |
| `org_role_id` | `str \| None` |  | `None` |
| `project_assignments` | `list[Mapping[str, Any]] \| None` |  | `None` |

### `service_account_list_keys`\{#service_accounts-service_account_list_keys}

List Service Account API Keys (GET /v2/serviceAccounts/\{serviceAccountId\}/apiKeys).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/serviceAccounts/{serviceAccountId}/apiKeys`

```python
service_account_list_keys(service_account_id: str, api_key_id: str | None = None, current_page: int | None = None, page_size: int | None = None, name: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str` | Yes |  |
| `api_key_id` | `str \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`apiKeys`, count=`count`

### `iter_service_account_keys`\{#service_accounts-iter_service_account_keys}

Iterate all items from service_account_list_keys across pages.

```python
iter_service_account_keys(service_account_id: str, api_key_id: str | None = None, current_page: int | None = None, page_size: int | None = None, name: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str` | Yes |  |
| `api_key_id` | `str \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |

### `service_account_create_key`\{#service_accounts-service_account_create_key}

Create Service Account API Key (POST /v2/serviceAccounts/\{serviceAccountId\}/apiKeys).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/serviceAccounts/{serviceAccountId}/apiKeys`

```python
service_account_create_key(service_account_id: str, name: str, expire_days: int, description: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str` | Yes |  |
| `name` | `str` | Yes |  |
| `expire_days` | `int` | Yes |  |
| `description` | `str \| None` |  | `None` |

### `service_account_delete_key`\{#service_accounts-service_account_delete_key}

Delete Service Account API Key (DELETE /v2/serviceAccounts/\{serviceAccountId\}/apiKeys/\{apiKeyId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/serviceAccounts/{serviceAccountId}/apiKeys/{apiKeyId}`

```python
service_account_delete_key(service_account_id: str, api_key_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str` | Yes |  |
| `api_key_id` | `str` | Yes |  |

### `service_account_get_key`\{#service_accounts-service_account_get_key}

Get Service Account API Key (GET /v2/serviceAccounts/\{serviceAccountId\}/apiKeys/\{apiKeyId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/serviceAccounts/{serviceAccountId}/apiKeys/{apiKeyId}`

```python
service_account_get_key(service_account_id: str, api_key_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str` | Yes |  |
| `api_key_id` | `str` | Yes |  |

### `service_account_edit_key`\{#service_accounts-service_account_edit_key}

Update Service Account API Key (PATCH /v2/serviceAccounts/\{serviceAccountId\}/apiKeys/\{apiKeyId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/serviceAccounts/{serviceAccountId}/apiKeys/{apiKeyId}`

```python
service_account_edit_key(service_account_id: str, api_key_id: str, name: str | None = None, description: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str` | Yes |  |
| `api_key_id` | `str` | Yes |  |
| `name` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |

### `service_account_unassign`\{#service_accounts-service_account_unassign}

Unassign Service Account from Project (DELETE /v2/serviceAccounts/\{serviceAccountId\}/projectAssignments/\{projectId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/serviceAccounts/{serviceAccountId}/projectAssignments/{projectId}`

```python
service_account_unassign(service_account_id: str, project_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str` | Yes |  |
| `project_id` | `str` | Yes |  |

### `service_account_update_project_roles`\{#service_accounts-service_account_update_project_roles}

Update Service Account Project Roles (PATCH /v2/serviceAccounts/\{serviceAccountId\}/projectAssignments/\{projectId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/serviceAccounts/{serviceAccountId}/projectAssignments/{projectId}`

```python
service_account_update_project_roles(service_account_id: str, project_id: str, project_role_ids: list[str], extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str` | Yes |  |
| `project_id` | `str` | Yes |  |
| `project_role_ids` | `list[str]` | Yes |  |

### `service_account_assign`\{#service_accounts-service_account_assign}

Assign Service Account to Project (POST /v2/serviceAccounts/\{serviceAccountId\}/projectAssignments/\{projectId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/serviceAccounts/{serviceAccountId}/projectAssignments/{projectId}`

```python
service_account_assign(service_account_id: str, project_id: str, project_role_ids: list[str] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `service_account_id` | `str` | Yes |  |
| `project_id` | `str` | Yes |  |
| `project_role_ids` | `list[str] \| None` |  | `None` |
