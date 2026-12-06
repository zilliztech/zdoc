---
title: "useDatabase() | Node.js"
slug: /node/node/Database-useDatabase
sidebar_label: "useDatabase()"
beta: false
added_since: v2.3.x
last_modified: v2.5.x
deprecate_since: false
notebook: false
description: "此操作为 gRPC 客户端设置活动 Database。 | Node.js"
type: docx
token: NDcldy9OLo62DLxw1a9cFSLsnYb
sidebar_position: 6
keywords: 
  - 知识库
  - 自然语言处理
  - AI 聊天机器人
  - 余弦距离
  - zilliz
  - zilliz cloud
  - 云
  - useDatabase()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# useDatabase()

此操作为 gRPC 客户端设置活动 Database。

```javascript
await milvusClient.useDatabase(data?)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.useDatabase({
    db_name: string
})
```

**参数：**

<NextChannel action="exclude">

- **db_name** (*string*) -

    要使用的 Database 名称。

    必须存在具有指定名称的 Database。否则会引发异常。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    要使用的 Database 名称。

    必须存在具有指定名称的 Database。否则会引发异常。

</NextChannel>

**返回：**

*Promise&lt;\{ error_code: string, reason: string }&gt;*

此方法返回一个 promise，该 promise 会解析为包含结果状态的对象。

```javascript
{
    error_code: string | number,
    reason: string
}
```

**参数：**

<NextChannel action="exclude">

- **error_code** (*string* | *number*) -

    表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。 

- **reason** (*string*) - 

    表示所报告错误原因的说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

<NextChannel action="include">

- **error_code** (*string* | *number*)

    表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。 

- **reason** (*string*)

    表示所报告错误原因的说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

**异常：**

- **Error**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.useDatabase({ db_name: 'new_db' });
```
