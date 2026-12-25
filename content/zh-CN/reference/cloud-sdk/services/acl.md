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
description: "AclClient 提供全局 ACL（RBAC）控制面接口，以简洁的资源名称暴露生成的 V2 操作。 | Cloud"
sidebar_position: 1
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# acl

AclClient 提供全局 ACL（RBAC）控制面接口，以简洁的资源名称暴露生成的 V2 操作。

AclClient 位于 zilliz_sdk.control.acl，提供全局 ACL（RBAC）控制平面接口。它以简洁的资源名称对外暴露生成的 V2 操作。

## 客户端\{#client}

```python
zilliz_sdk.control.acl.AclClient
```

- 客户端: `AclClient` — `client.acl`
- 全局控制面

## 方法\{#methods}
- [`add_acl_group_role()`](./acl/add_acl_group_role.md)
- [`add_group_role()`](./acl/add_group_role.md)
- [`add_member_acl_role()`](./acl/add_member_acl_role.md)
- [`add_member_role()`](./acl/add_member_role.md)
- [`create_acl_role()`](./acl/create_acl_role.md)
- [`create_role()`](./acl/create_role.md)
- [`delete_acl_role()`](./acl/delete_acl_role.md)
- [`delete_role()`](./acl/delete_role.md)
- [`get_acl_group_roles()`](./acl/get_acl_group_roles.md)
- [`get_acl_role()`](./acl/get_acl_role.md)
- [`get_group_roles()`](./acl/get_group_roles.md)
- [`get_member()`](./acl/get_member.md)
- [`get_member_acl_roles()`](./acl/get_member_acl_roles.md)
- [`get_member_roles()`](./acl/get_member_roles.md)
- [`get_role()`](./acl/get_role.md)
- [`iter_acl_group_members()`](./acl/iter_acl_group_members.md)
- [`iter_acl_groups()`](./acl/iter_acl_groups.md)
- [`iter_acl_role_principals()`](./acl/iter_acl_role_principals.md)
- [`iter_acl_roles()`](./acl/iter_acl_roles.md)
- [`iter_group_members()`](./acl/iter_group_members.md)
- [`iter_groups()`](./acl/iter_groups.md)
- [`iter_role_principals()`](./acl/iter_role_principals.md)
- [`iter_roles()`](./acl/iter_roles.md)
- [`list_acl_group_members()`](./acl/list_acl_group_members.md)
- [`list_acl_groups()`](./acl/list_acl_groups.md)
- [`list_acl_role_principals()`](./acl/list_acl_role_principals.md)
- [`list_acl_roles()`](./acl/list_acl_roles.md)
- [`list_group_members()`](./acl/list_group_members.md)
- [`list_groups()`](./acl/list_groups.md)
- [`list_role_principals()`](./acl/list_role_principals.md)
- [`list_roles()`](./acl/list_roles.md)
- [`remove_acl_group_role()`](./acl/remove_acl_group_role.md)
- [`remove_group_role()`](./acl/remove_group_role.md)
- [`remove_member_acl_role()`](./acl/remove_member_acl_role.md)
- [`remove_member_role()`](./acl/remove_member_role.md)
- [`update_acl_role()`](./acl/update_acl_role.md)
- [`update_role()`](./acl/update_role.md)
