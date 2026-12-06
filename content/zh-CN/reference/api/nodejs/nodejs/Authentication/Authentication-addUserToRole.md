---
title: "addUserToRole() | Node.js"
slug: /node/node/Authentication-addUserToRole
sidebar_label: "addUserToRole()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会将用户添加到特定角色。 | Node.js"
type: docx
token: Qc72dTKgroNdHjxIG2xcwNdmnHb
sidebar_position: 2
keywords: 
  - llm-as-a-judge
  - 混合向量搜索
  - 视频去重
  - 视频相似性搜索
  - zilliz
  - zilliz cloud
  - cloud
  - addUserToRole()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# addUserToRole()

此操作会将用户添加到特定角色。

```javascript
await milvusClient.addUserToRole(data)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.addUserToRole({
   username: string,
   roleName: string,
   timeout?: number
 })
```

**参数：**

<NextChannel action="exclude">

- **username** (*string*) -

    **[必需]**

    用户名称。

- **roleName** (*string*) -

    **[必需]**

    角色名称

- **timeout** (*number*) -  

    此操作的超时时长。 

    将其设置为 **None** 表示当收到任意响应或发生任意错误时，此操作即超时。

</NextChannel>

<NextChannel action="include">

- **username** (*string*)

    **[必需]**

    用户名称。

- **roleName** (*string*)

    **[必需]**

    角色名称

- **timeout** (*number*)

    此操作的超时时长。 

    将其设置为 **None** 表示当收到任意响应或发生任意错误时，此操作即超时。

</NextChannel>

**返回：**

*Promise\<ResStatus\>*

此方法返回一个 promise，该 promise 会解析为 **ResStatus** 对象。

```javascript
{
    code: number,
    error_code: string | number,
    reason: string
}
```

**参数：**

<NextChannel action="exclude">

- **code** (*number*) -

    表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

- **error_code** (*string* | *number*) -

    表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。 

- **reason** (*string*) - 

    表示所报告错误原因的说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

- **error_code** (*string* | *number*)

    表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。 

- **reason** (*string*)

    表示所报告错误原因的说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

**异常：**

- **Error**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```javascript
await milvusClient.addUserToRole({
    username: 'myUser',
    roleName: 'myRole'
});
```
