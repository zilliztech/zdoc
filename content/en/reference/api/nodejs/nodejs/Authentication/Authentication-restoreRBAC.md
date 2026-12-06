---
title: "restoreRBAC() | Node.js"
slug: /node/node/Authentication-restoreRBAC
sidebar_label: "restoreRBAC()"
beta: FALSE
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation restores RBAC configurations from a backup. | Node.js"
type: origin
token: shared-Authentication-restoreRBAC
keywords: 
  - restore
  - restore rbac
  - rbac
  - zilliz
  - zilliz cloud
  - cloud
  - restoreRBAC()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# restoreRBAC()

This operation restores RBAC configurations from a backup.

```javascript
await milvusClient.restoreRBAC(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.restoreRBAC({
    RBAC_meta: RBACMeta,
    timeout?: number
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **RBAC_meta** (*[RBACMeta](./Authentication-RBACMeta)*) -

    **[REQUIRED]**

    The full RBAC meta to restore, including users, roles, grants, and privilege groups.

- **timeout** (*number*) -  

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

<NextChannel action="include">

- **RBAC_meta** (*[RBACMeta](./Authentication-RBACMeta)*)

    **[REQUIRED]**

    The full RBAC meta to restore, including users, roles, grants, and privilege groups.

- **timeout** (*number*)

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

**RETURNS:**

*Promise\<ResStatus\>*

This method returns a promise that resolves to a **ResStatus** object.

```javascript
{
    code: number,
    error_code: string | number,
    reason: string
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **code** (*number*) -

    A code that indicates the operation result. It remains **0** if this operation succeeds.

- **error_code** (*string* | *number*) -

    An error code that indicates an occurred error. It remains **Success** if this operation succeeds. 

- **reason** (*string*) - 

    The reason that indicates the reason for the reported error. It remains an empty string if this operation succeeds.

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    A code that indicates the operation result. It remains **0** if this operation succeeds.

- **error_code** (*string* | *number*)

    An error code that indicates an occurred error. It remains **Success** if this operation succeeds. 

- **reason** (*string*)

    The reason that indicates the reason for the reported error. It remains an empty string if this operation succeeds.

</NextChannel>

**EXCEPTIONS:**

- **Error**

    This exception is raised when any error occurs during this operation.

## Example\{#example}

```javascript
const rbacMeta = {
    users: [],
    roles: [],
    grants: [],
    privilege_groups: []
}

await milvusClient.restoreRBAC({
  RBAC_meta: rbacMeta,
});
```
