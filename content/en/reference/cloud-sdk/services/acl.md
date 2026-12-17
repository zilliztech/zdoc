---
title: "acl | Cloud"
slug: /cloud-sdk/services/acl
sidebar_label: "acl"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Global ACL (RBAC) control-plane client aliasing generated V2 operations onto concise resource names. | Cloud"
sidebar_position: 1
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# acl

Global ACL (RBAC) control-plane client aliasing generated V2 operations onto concise resource names.

## Client\{#client}
- Client: `AclClient` — `client.acl`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `list_acl_groups`\{#acl-list_acl_groups}

List SCIM Groups (GET /v2/groups).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/groups`

```python
list_acl_groups(current_page: int, page_size: int, group_name: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `current_page` | `int` | Yes |  |
| `page_size` | `int` | Yes |  |
| `group_name` | `str \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`groups`, count=`count`

**Iteration:** `iter_acl_groups(...)` walks every page of this operation — see [`iter_acl_groups`](#acl-iter_acl_groups).

### `iter_acl_groups`\{#acl-iter_acl_groups}

Iterate all items from list_acl_groups across pages.

```python
iter_acl_groups(current_page: int, page_size: int, group_name: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `current_page` | `int` | Yes |  |
| `page_size` | `int` | Yes |  |
| `group_name` | `str \| None` |  | `None` |

### `list_acl_group_members`\{#acl-list_acl_group_members}

List Group Members (GET /v2/groups/\{groupId\}/members).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/groups/{groupId}/members`

```python
list_acl_group_members(group_id: str, current_page: int, page_size: int, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `group_id` | `str` | Yes |  |
| `current_page` | `int` | Yes |  |
| `page_size` | `int` | Yes |  |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`members`, count=`count`

**Iteration:** `iter_acl_group_members(...)` walks every page of this operation — see [`iter_acl_group_members`](#acl-iter_acl_group_members).

### `iter_acl_group_members`\{#acl-iter_acl_group_members}

Iterate all items from list_acl_group_members across pages.

```python
iter_acl_group_members(group_id: str, current_page: int, page_size: int, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `group_id` | `str` | Yes |  |
| `current_page` | `int` | Yes |  |
| `page_size` | `int` | Yes |  |

### `get_acl_group_roles`\{#acl-get_acl_group_roles}

List Group Roles (GET /v2/groups/\{groupId\}/roles).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/groups/{groupId}/roles`

```python
get_acl_group_roles(group_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `group_id` | `str` | Yes |  |

### `remove_acl_group_role`\{#acl-remove_acl_group_role}

Revoke Role from Group (DELETE /v2/groups/\{groupId\}/roles/\{roleId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/groups/{groupId}/roles/{roleId}`

```python
remove_acl_group_role(group_id: str, role_id: str, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `group_id` | `str` | Yes |  |
| `role_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

### `add_acl_group_role`\{#acl-add_acl_group_role}

Grant Role to Group (PUT /v2/groups/\{groupId\}/roles/\{roleId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PUT /v2/groups/{groupId}/roles/{roleId}`

```python
add_acl_group_role(group_id: str, role_id: str, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `group_id` | `str` | Yes |  |
| `role_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

### `get_member_acl_roles`\{#acl-get_member_acl_roles}

List Member Roles (GET /v2/members/\{user_id\}/roles).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/members/{user_id}/roles`

```python
get_member_acl_roles(user_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `user_id` | `str` | Yes |  |

### `remove_member_acl_role`\{#acl-remove_member_acl_role}

Revoke Role from Member (DELETE /v2/members/\{user_id\}/roles/\{roleId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/members/{user_id}/roles/{roleId}`

```python
remove_member_acl_role(user_id: str, role_id: str, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `user_id` | `str` | Yes |  |
| `role_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

### `add_member_acl_role`\{#acl-add_member_acl_role}

Grant Role to Member (PUT /v2/members/\{user_id\}/roles/\{roleId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PUT /v2/members/{user_id}/roles/{roleId}`

```python
add_member_acl_role(user_id: str, role_id: str, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `user_id` | `str` | Yes |  |
| `role_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

### `list_acl_roles`\{#acl-list_acl_roles}

List ACL Roles (GET /v2/roles).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/roles`

```python
list_acl_roles(role_type: str, current_page: int, page_size: int, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_type` | `str` | Yes |  |
| `current_page` | `int` | Yes |  |
| `page_size` | `int` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`roles`, count=`count`

**Iteration:** `iter_acl_roles(...)` walks every page of this operation — see [`iter_acl_roles`](#acl-iter_acl_roles).

### `iter_acl_roles`\{#acl-iter_acl_roles}

Iterate all items from list_acl_roles across pages.

```python
iter_acl_roles(role_type: str, current_page: int, page_size: int, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_type` | `str` | Yes |  |
| `current_page` | `int` | Yes |  |
| `page_size` | `int` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

### `create_acl_role`\{#acl-create_acl_role}

Create ACL Role (POST /v2/roles).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/roles`

```python
create_acl_role(project_id: str, role_name: str, policies: list[Mapping[str, Any]], description: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `role_name` | `str` | Yes |  |
| `policies` | `list[Mapping[str, Any]]` | Yes |  |
| `description` | `str \| None` |  | `None` |

### `delete_acl_role`\{#acl-delete_acl_role}

Delete ACL Role (DELETE /v2/roles/\{roleId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/roles/{roleId}`

```python
delete_acl_role(role_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_id` | `str` | Yes |  |

### `get_acl_role`\{#acl-get_acl_role}

Describe ACL Role (GET /v2/roles/\{roleId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/roles/{roleId}`

```python
get_acl_role(role_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_id` | `str` | Yes |  |

### `update_acl_role`\{#acl-update_acl_role}

Update ACL Role (PUT /v2/roles/\{roleId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PUT /v2/roles/{roleId}`

```python
update_acl_role(role_id: str, project_id: str | None = None, role_name: str | None = None, description: str | None = None, policies: list[Mapping[str, Any]] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `role_name` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `policies` | `list[Mapping[str, Any]] \| None` |  | `None` |

### `list_acl_role_principals`\{#acl-list_acl_role_principals}

List ACL Role Principals (GET /v2/roles/\{roleId\}/principals).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/roles/{roleId}/principals`

```python
list_acl_role_principals(role_id: str, current_page: int, page_size: int, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_id` | `str` | Yes |  |
| `current_page` | `int` | Yes |  |
| `page_size` | `int` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`principals`, count=`count`

**Iteration:** `iter_acl_role_principals(...)` walks every page of this operation — see [`iter_acl_role_principals`](#acl-iter_acl_role_principals).

### `iter_acl_role_principals`\{#acl-iter_acl_role_principals}

Iterate all items from list_acl_role_principals across pages.

```python
iter_acl_role_principals(role_id: str, current_page: int, page_size: int, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_id` | `str` | Yes |  |
| `current_page` | `int` | Yes |  |
| `page_size` | `int` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

### `get_role`\{#acl-get_role}

Describe ACL Role (GET /v2/roles/\{roleId\}).

```python
get_role(role_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_id` | `str` | Yes |  |

### `delete_role`\{#acl-delete_role}

Delete ACL Role (DELETE /v2/roles/\{roleId\}).

```python
delete_role(role_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_id` | `str` | Yes |  |

### `get_member_roles`\{#acl-get_member_roles}

List Member Roles (GET /v2/members/\{user_id\}/roles).

```python
get_member_roles(user_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `user_id` | `str` | Yes |  |

### `add_member_role`\{#acl-add_member_role}

Grant Role to Member (PUT /v2/members/\{user_id\}/roles/\{roleId\}).

```python
add_member_role(user_id: str, role_id: str, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `user_id` | `str` | Yes |  |
| `role_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

### `remove_member_role`\{#acl-remove_member_role}

Revoke Role from Member (DELETE /v2/members/\{user_id\}/roles/\{roleId\}).

```python
remove_member_role(user_id: str, role_id: str, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `user_id` | `str` | Yes |  |
| `role_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

### `get_group_roles`\{#acl-get_group_roles}

List Group Roles (GET /v2/groups/\{groupId\}/roles).

```python
get_group_roles(group_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `group_id` | `str` | Yes |  |

### `add_group_role`\{#acl-add_group_role}

Grant Role to Group (PUT /v2/groups/\{groupId\}/roles/\{roleId\}).

```python
add_group_role(group_id: str, role_id: str, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `group_id` | `str` | Yes |  |
| `role_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

### `remove_group_role`\{#acl-remove_group_role}

Revoke Role from Group (DELETE /v2/groups/\{groupId\}/roles/\{roleId\}).

```python
remove_group_role(group_id: str, role_id: str, project_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `group_id` | `str` | Yes |  |
| `role_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |

### `list_roles`\{#acl-list_roles}

List ACL roles for a scope (GET /v2/roles).

```python
list_roles(role_type: str, project_id: str | None = None, current_page: int | None = None, page_size: int | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_type` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`roles`, count=`count`

**Iteration:** `iter_roles(...)` walks every page of this operation — see [`iter_roles`](#acl-iter_roles).

### `iter_roles`\{#acl-iter_roles}

Iterate all roles from list_roles across pages.

```python
iter_roles(role_type: str) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_type` | `str` | Yes |  |

### `create_role`\{#acl-create_role}

Create a custom project-scoped ACL role (POST /v2/roles).

```python
create_role(project_id: str, role_name: str, policies: Sequence[Mapping[str, Any]], description: str | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `role_name` | `str` | Yes |  |
| `policies` | `Sequence[Mapping[str, Any]]` | Yes |  |
| `description` | `str \| None` |  | `None` |

### `update_role`\{#acl-update_role}

Update a custom ACL role (PUT /v2/roles/\{roleId\}).

```python
update_role(role_id: str, project_id: str | None = None, role_name: str | None = None, description: str | None = None, policies: Sequence[Mapping[str, Any]] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `role_name` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `policies` | `Sequence[Mapping[str, Any]] \| None` |  | `None` |

### `list_role_principals`\{#acl-list_role_principals}

List principals bound to a role (GET /v2/roles/\{roleId\}/principals).

```python
list_role_principals(role_id: str, project_id: str | None = None, current_page: int | None = None, page_size: int | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`principals`, count=`count`

**Iteration:** `iter_role_principals(...)` walks every page of this operation — see [`iter_role_principals`](#acl-iter_role_principals).

### `iter_role_principals`\{#acl-iter_role_principals}

Iterate all principals from list_role_principals across pages.

```python
iter_role_principals(role_id: str) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `role_id` | `str` | Yes |  |

### `get_member`\{#acl-get_member}

Resolve an organization member by email or user_id (GET /v2/members).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/members`

```python
get_member(email: str | None = None, user_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `email` | `str \| None` |  | `None` |
| `user_id` | `str \| None` |  | `None` |

### `list_groups`\{#acl-list_groups}

List organization SCIM groups (GET /v2/groups).

```python
list_groups(group_name: str | None = None, current_page: int | None = None, page_size: int | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `group_name` | `str \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`groups`, count=`count`

**Iteration:** `iter_groups(...)` walks every page of this operation — see [`iter_groups`](#acl-iter_groups).

### `iter_groups`\{#acl-iter_groups}

Iterate all SCIM groups from list_groups across pages.

```python
iter_groups() -> Iterator[dict[str, Any]]
```

### `list_group_members`\{#acl-list_group_members}

List members of a SCIM group (GET /v2/groups/\{groupId\}/members).

```python
list_group_members(group_id: str, current_page: int | None = None, page_size: int | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `group_id` | `str` | Yes |  |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`members`, count=`count`

**Iteration:** `iter_group_members(...)` walks every page of this operation — see [`iter_group_members`](#acl-iter_group_members).

### `iter_group_members`\{#acl-iter_group_members}

Iterate all members from list_group_members across pages.

```python
iter_group_members(group_id: str) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `group_id` | `str` | Yes |  |
