---
title: "checkCompatibility() | Node.js"
slug: /node/node/Client-checkCompatibility
sidebar_label: "checkCompatibility()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作用于检查 SDK 与 Milvus 服务器的兼容性。 | Node.js"
type: docx
token: Tq1Md4GuIoNbfuxK03ncIa7onMc
sidebar_position: 1
keywords: 
  - 异常检测
  - 句子转换器
  - 推荐系统
  - 信息检索
  - zilliz
  - zilliz cloud
  - 云
  - checkCompatibility()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# checkCompatibility()

此操作用于检查 SDK 与 Milvus 服务器的兼容性。

```javascript
await milvusClient.checkCompatibility(data?)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.checkCompatibility({
    checker?: Function,
    message?: string
})
```

**参数：**

<NextChannel action="exclude">

- **checker** (*Function*) -

    如果当前 SDK 兼容，则会调用此回调函数。

- **message** (*string*) -  

    如果 SDK 不兼容，则抛出的错误消息。

</NextChannel>

<NextChannel action="include">

- **checker** (*Function*)

    如果当前 SDK 兼容，则会调用此回调函数。

- **message** (*string*)

    如果 SDK 不兼容，则抛出的错误消息。

</NextChannel>

**返回值：**

*Promise&lt;any&gt;*

一个 Promise，会解析为指定 checker 函数的结果。

**异常：**

- **Error**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```javascript
await milvusClient.checkCompatibility({
   checker: () => { console.log("compatible") },
   message: "incompatible"
});
```
