---
title: "getCompactionState() | Node.js"
slug: /node/node/Management-getCompactionState
sidebar_label: "getCompactionState()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作列出在特定 Collection 上收集的统计信息。| Node.js"
type: docx
token: CRFLdvgkhoeRikxMcMAcJk3qnIc
sidebar_position: 9
keywords: 
  - milvus 基准测试
  - 托管式 Milvus
  - Serverless 向量 Database
  - Milvus 开源
  - zilliz
  - Zilliz Cloud
  - 云
  - getCompactionState()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getCompactionState()

此操作列出在特定 Collection 上收集的统计信息。

```javascript
await milvusClient.getCompactionState(data)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.getCompactionState({ 
    compactionID: string | number,
    timeout?: number 
})
```

**参数：**

<NextChannel action="exclude">

- **compactionID** (*string | number*) -

    **[必需]**

    由调用 [`compact()`](./Management-compact) 返回的 Compaction 作业 ID。

- **timeout** (*number*) -

    此操作的超时时长。

    将其设置为 **None** 表示当返回任意响应或发生错误时，此操作将超时。

</NextChannel>

<NextChannel action="include">

- **compactionID** (*string | number*)

    **[必需]**

    由调用 [`compact()`](./Management-compact) 返回的 Compaction 作业 ID。

- **timeout** (*number*)

    此操作的超时时长。

    将其设置为 **None** 表示当返回任意响应或发生错误时，此操作将超时。

</NextChannel>

**返回：**

*Promise&lt;GetCompactionStateResponse&gt;*

此方法返回一个 promise，该 promise 会解析为 **GetCompactionStateResponse** 对象。

```javascript
{
    state: CompactionState,
    executingPlanNo: string,
    timeoutPlanNo: string,
    completedPlanNo: string,
    failedPlanNo: string,
    status:  ResStatus
}
```

**参数：**

<NextChannel action="exclude">

- **state** (*[CompactionState](./Management-CompactionState)*) -

</NextChannel>

<NextChannel action="include">

- **state** (*[CompactionState](./Management-CompactionState)*)

</NextChannel>

Compaction 的聚合状态。可能的值包括 **UndefiedState**、**Executing** 和 **Completed**。

<NextChannel action="exclude">

- **executingPlanNo** (*string*) -
仍在执行的计划数量。

- **timeoutPlanNo** (*string*) -
已超时的计划数量。

- **completedPlanNo** (*string*) -
成功完成的计划数量。

- **failedPlanNo** (*string*) -
失败的计划数量。

- **ResStatus**
**ResStatus** 对象。

    - **code** (*number*) -

        指示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** (*string* | *number*) -

        指示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

    - **reason** (*string*) -

        指示所报告错误原因的原因说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

<NextChannel action="include">

- **executingPlanNo** (*string*)
仍在执行的计划数量。

- **timeoutPlanNo** (*string*)
已超时的计划数量。

- **completedPlanNo** (*string*)
成功完成的计划数量。

- **failedPlanNo** (*string*)
失败的计划数量。

- **ResStatus**
**ResStatus** 对象。

    - **code** (*number*)

        指示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** (*string* | *number*)

        指示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

    - **reason** (*string*)

        指示所报告错误原因的原因说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

**异常：**

- **Error**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.getCompactionState({
    compactionID: 'your_compaction_id',
});
```
