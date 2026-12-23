---
title: "computePhraseMatchSlop() | Node.js"
slug: /node/node/Collections-computePhraseMatchSlop
sidebar_label: "computePhraseMatchSlop()"
beta: FALSE
added_since: v3.0.6
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "计算每个输入文本相对于查询短语的最小短语匹配 slop。 | Node.js"
type: origin
token: shared-Collections-computePhraseMatchSlop
sidebar_position: 1
keywords: 
  - computePhraseMatchSlop
  - 短语匹配
  - slop
  - 文本搜索
  - analyzer_params
displayed_sidebar: nodeSidebar

---

# computePhraseMatchSlop()

此操作计算每个输入文本相对于查询短语的最小短语匹配 slop。已在 Milvus 3.0.6 或更高版本上验证。

```javascript
await milvusClient.computePhraseMatchSlop(data: ComputePhraseMatchSlopReq)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.computePhraseMatchSlop({
    analyzer_params?: Record<string, any>,
    query_text: string,
    data_texts: string[],
    timeout?: number,
})
```

**参数：**

- **analyzer_params** (*Record&lt;string, any&gt;*)

    要使用的 Analyzer 设置。空对象将使用服务器的默认 Analyzer。

- **query_text** (*string*)

    **[必需]**

    用于与每个数据文本匹配的短语文本。

- **data_texts** (*string[]*)

    **[必需]**

    用于与短语进行比较的文本。

- **timeout** (*number*)

    用于 RPC 的可选时长，单位为毫秒。如果将其设置为 `undefined`，客户端会持续等待，直到服务器响应或发生错误。该值默认为 `undefined`。

**返回：**

*Promise&lt;ComputePhraseMatchSlopResponse&gt;*

此方法返回一个 Promise，该 Promise 解析为 **ComputePhraseMatchSlopResponse** 对象。

```javascript
{
    status:  ResStatus,
    is_match: boolean[],
    slops: string[]
}
```

**参数：**

- **is_match** (*boolean[]*)

    对于每个数据文本，指示查询短语是否匹配。

- **slops** (*string[]*)

    每个数据文本的最小 slop，以十进制字符串形式返回。值为 **-1** 表示不匹配。

- **ResStatus**

    **ResStatus** 对象。

    - **code** (*number*)

        指示操作结果的代码。如果此操作成功，该值保持为 **0**。

    - **error_code** (*string* | *number*)

        指示所发生错误的错误代码。如果此操作成功，该值保持为 **Success**。

    - **reason** (*string*)

        指示所报告错误原因的字符串。如果此操作成功，该值保持为空字符串。

**异常：**

- **Error**

    当此操作过程中发生任何错误时，会引发此异常。

## 示例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.computePhraseMatchSlop({
    query_text: 'hello world',
    data_texts: ['hello', 'hello world'],
});
console.log(res.slops);
```
