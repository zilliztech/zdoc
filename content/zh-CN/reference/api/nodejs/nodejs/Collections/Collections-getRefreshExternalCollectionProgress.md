---
title: "getRefreshExternalCollectionProgress() | Node.js"
slug: /node/node/Collections-getRefreshExternalCollectionProgress
sidebar_label: "getRefreshExternalCollectionProgress()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作检查外部 Collection 刷新作业的进度。请使用 refreshExternalCollection() 返回的 jobid。 | Node.js"
type: docx
token: E7pZd2Yfzolgiyxcvz8cSFfKnoc
sidebar_position: 29
keywords: 
  - 异常检测
  - 句子转换器
  - 推荐系统
  - 信息检索
  - zilliz
  - zilliz cloud
  - 云
  - getRefreshExternalCollectionProgress()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getRefreshExternalCollectionProgress()

此操作检查外部 Collection 刷新作业的进度。请使用 refreshExternalCollection() 返回的 job_id。

```javascript
await milvusClient.getRefreshExternalCollectionProgress(data: GetRefreshExternalCollectionProgressReq)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.getRefreshExternalCollectionProgress({
    job_id: number | string,
    timeout?: number,
    client_request_id?: string,
})
```

**参数：**

<NextChannel action="exclude">

- **job_id** （*number | string*） -
**[必需]**
refreshExternalCollection() 返回的作业 ID。

- **timeout** （*number*） -
可选，用于指定 RPC 的持续时间，单位为毫秒。如果将其设置为 undefined，客户端会持续等待，直到服务器响应或发生错误。该值默认为 undefined。

- **client_request_id** （*string*） -
用于请求跟踪的追踪 ID。可选。

</NextChannel>

<NextChannel action="include">

- **job_id** (*number | string*)
**[必需]**
refreshExternalCollection() 返回的作业 ID。

- **timeout** (*number*)
可选，用于指定 RPC 的持续时间，单位为毫秒。如果将其设置为 undefined，客户端会持续等待，直到服务器响应或发生错误。该值默认为 undefined。

- **client_request_id** (*string*)
可选，由调用方提供，用于请求跟踪以及与日志或追踪关联的 ID。SDK 会将其作为 `client-request-id` gRPC 元数据标头发送，且绝不会自动生成该值。请为每个请求使用唯一值，例如 UUID。OpenTelemetry trace-ID 形式的值（32 个小写十六进制字符）也会被客户端遥测用作 trace ID。

</NextChannel>

**返回：**

*Promise&lt;GetRefreshExternalCollectionProgressResponse&gt;*

此方法返回一个 promise，解析为 **GetRefreshExternalCollectionProgressResponse** 对象。

```javascript
{
    job_info: RefreshExternalCollectionJobInfo,
    status:  ResStatus
}
```

**参数：**

<NextChannel action="exclude">

- **job_info** （*[RefreshExternalCollectionJobInfo](./Collections-RefreshExternalCollectionJobInfo)*） -

</NextChannel>

<NextChannel action="include">

- **job_info** (*[RefreshExternalCollectionJobInfo](./Collections-RefreshExternalCollectionJobInfo)*)

</NextChannel>

刷新作业的当前状态。

<NextChannel action="exclude">

    - **job_id** （*string*） -

        作业标识符。

    - **collection_name** （*string*） -

        正在刷新的外部 Collection。

    - **state** （*RefreshExternalCollectionState*） -

        当前作业状态。可选值为 **RefreshPending**、**RefreshInProgress**、**RefreshCompleted** 和 **RefreshFailed**。

    - **progress** （*string*） -

        完成百分比，以 **"0"** 到 **"100"** 之间的整数表示。

    - **reason** （*string*） -

        当 **state** 为 **RefreshFailed** 时的失败原因；否则为空字符串。

    - **external_source** （*string*） -

        作业捕获的外部源路径。

    - **start_time** （*string*） -

        作业开始的时间。

    - **end_time** （*string*） -

        作业结束的时间；如果作业仍在运行，则为空字符串。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** （*number*） -

        表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** （*string* | *number*） -

        表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

    - **reason** （*string*） -

        表示所报告错误原因的说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

<NextChannel action="include">

    - **job_id** (*string*)

        作业标识符。

    - **collection_name** (*string*)

        正在刷新的外部 Collection。

    - **state** (*RefreshExternalCollectionState*)

        当前作业状态。可选值为 **RefreshPending**、**RefreshInProgress**、**RefreshCompleted** 和 **RefreshFailed**。刷新作业会从 **RefreshInProgress** 转换为 **RefreshCompleted** 或 **RefreshFailed**。

    - **progress** (*string*)

        完成百分比，以 **"0"** 到 **"100"** 之间的整数表示。

    - **reason** (*string*)

        当 **state** 为 **RefreshFailed** 时的失败原因；否则为空字符串。

    - **external_source** (*string*)

        作业捕获的外部源路径。

    - **start_time** (*string*)

        作业开始的时间。

    - **end_time** (*string*)

        作业结束的时间；如果作业仍在运行，则为空字符串。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*)

        表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** (*string* | *number*)

        表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

    - **reason** (*string*)

        表示所报告错误原因的说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

**异常：**

- **Error**

    此操作过程中发生任何错误时，会引发此异常。

## 示例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const progress = await client.getRefreshExternalCollectionProgress({
    job_id: 'job_12345',
});
```
