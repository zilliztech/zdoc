---
title: "alterAlias() | Node.js"
slug: /node/node/Collections-alterAlias
sidebar_label: "alterAlias()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会将一个 Collection 的别名重新分配给另一个 Collection。 | Node.js"
type: docx
token: DXTLdtFCso7fo6xJHShc7XLpngh
sidebar_position: 1
keywords: 
  - 知识库
  - 自然语言处理
  - AI 聊天机器人
  - 余弦距离
  - zilliz
  - zilliz cloud
  - 云
  - alterAlias()
  - nodejs30
displayed_sidebar: nodeSidebar

---

import Admonition from '@theme/Admonition';

# alterAlias()

此操作会将一个 Collection 的别名重新分配给另一个 Collection。

```javascript
await milvusClient.alterAlias(data)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.alterAlias({
   alias: string,
   db_name: string
   collection_name: string,
   timeout?: number
 })
```

**参数：**

<NextChannel action="exclude">

- **alias** （*string*） -

    **[必需]**

    Collection 的别名。请注意，该别名应提前存在。

    <Admonition type="info" icon="📘" title="Notes">
    
    Collection 别名是 Collection 的附加名称。当您希望将应用程序切换到新的 Collection 而无需对代码做任何更改时，Collection 别名会很有用。
    
    在 Milvus 中，Collection 别名是全局唯一标识符。一个别名只能分配给一个 Collection。反之，一个 Collection 可以拥有多个别名。
    
    以下是将一个 Collection 的别名重新分配给另一个 Collection 的示例：
    
    假设有两个 Collection：`collection_1` 和 `collection_2`。还有一个名为 `bob` 的 Collection 别名，它最初分配给 `collection_1`：
    
    - `collection_1` 的别名 = ["bob"]
    
    - `collection_2` 的别名 = []
    
    调用 `alter_alias("collection_2", "bob")` 后：
    
    - `collection_1` 的别名 = []
    
    - `collection_2` 的别名 = ["bob"]
    
    </Admonition>

- **db_name** （*string*） -

    保存目标 Collection 的 Database 名称。

- **collection_name** （*string*） -

    **[必需]**

    要重新分配别名的目标 Collection 名称。

- **timeout** （*number*）

    此操作的超时时间。

    将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

</NextChannel>

<NextChannel action="include">

- **alias** (*string*)

    **[必需]**

    Collection 的别名。请注意，该别名应提前存在。

    <Admonition type="info" icon="📘" title="Notes">
    
    Collection 别名是 Collection 的附加名称。当您希望将应用程序切换到新的 Collection 而无需对代码做任何更改时，Collection 别名会很有用。
    
    在 Milvus 中，Collection 别名是全局唯一标识符。一个别名只能分配给一个 Collection。反之，一个 Collection 可以拥有多个别名。
    
    以下是将一个 Collection 的别名重新分配给另一个 Collection 的示例：
    
    假设有两个 Collection：`collection_1` 和 `collection_2`。还有一个名为 `bob` 的 Collection 别名，它最初分配给 `collection_1`：
    
    - `collection_1` 的别名 = ["bob"]
    
    - `collection_2` 的别名 = []
    
    调用 `alter_alias("collection_2", "bob")` 后：
    
    - `collection_1` 的别名 = []
    
    - `collection_2` 的别名 = ["bob"]
    
    </Admonition>

- **db_name** (*string*)

    保存目标 Collection 的 Database 名称。

- **collection_name** (*string*)

    **[必需]**

    要重新分配别名的目标 Collection 名称。

- **timeout** （*number*）

    此操作的超时时间。

    将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

</NextChannel>

**返回：**

*Promise\<ResStatus\>*

此方法返回一个 Promise，其解析结果为 **ResStatus** 对象。

```javascript
{
    code: number,
    error_code: string | number,
    reason: string
}
```

**参数：**

<NextChannel action="exclude">

- **code** （*number*） -

    表示操作结果的代码。如果此操作成功，则该值保持为 **0**。

- **error_code** （*string* | *number*） -

    表示所发生错误的错误代码。如果此操作成功，则该值保持为 **Success**。

- **reason** （*string*） -

    表示所报告错误原因的原因。如果此操作成功，则该值为空字符串。

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    表示操作结果的代码。如果此操作成功，则该值保持为 **0**。

- **error_code** (*string* | *number*)

    表示所发生错误的错误代码。如果此操作成功，则该值保持为 **Success**。

- **reason** (*string*)

    表示所报告错误原因的原因。如果此操作成功，则该值为空字符串。

</NextChannel>

**异常：**

- **Error**

    当此操作期间发生任何错误时，会引发此异常。

## 示例\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.alterAlias({
   alias: 'my_collection_alias',
   collection_name: 'my_collection',
});
```
