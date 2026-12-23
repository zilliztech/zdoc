---
title: "computePhraseMatchSlop() | Node.js"
slug: /node/node/Collections-computePhraseMatchSlop
sidebar_label: "computePhraseMatchSlop()"
beta: FALSE
added_since: v3.0.6
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "クエリフレーズに対する各入力テキストのフレーズマッチ slop の最小値を計算します。 | Node.js"
type: origin
token: shared-Collections-computePhraseMatchSlop
sidebar_position: 1
keywords: 
  - computePhraseMatchSlop
  - フレーズマッチ
  - slop
  - テキスト検索
  - analyzer_params
displayed_sidebar: nodeSidebar

---

# computePhraseMatchSlop()

この操作は、各入力テキストのフレーズマッチ slop の最小値を計算します。Milvus 3.0.6 以降で検証済みです。

```javascript
await milvusClient.computePhraseMatchSlop(data: ComputePhraseMatchSlopReq)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.computePhraseMatchSlop({
    analyzer_params?: Record<string, any>,
    query_text: string,
    data_texts: string[],
    timeout?: number,
})
```

**パラメーター:**

- **analyzer_params** (*Record&lt;string, any&gt;*)

    使用するアナライザー設定です。空のオブジェクトは、サーバーのデフォルトアナライザーを使用します。

- **query_text** (*string*)

    **[必須]**

    各データテキストと照合するフレーズテキストです。

- **data_texts** (*string[]*)

    **[必須]**

    フレーズと比較するテキストです。

- **timeout** (*number*)

    RPC に許容される時間をミリ秒単位で指定する省略可能な値です。`undefined` に設定した場合、クライアントはサーバーが応答するかエラーが発生するまで待機し続けます。デフォルトは `undefined` です。

**戻り値:**

*Promise&lt;ComputePhraseMatchSlopResponse&gt;*

このメソッドは、**ComputePhraseMatchSlopResponse** オブジェクトに解決される promise を返します。

```javascript
{
    status:  ResStatus,
    is_match: boolean[],
    slops: string[]
}
```

**パラメーター:**

- **is_match** (*boolean[]*)

    各データテキストについて、クエリフレーズが一致したかどうかを示します。

- **slops** (*string[]*)

    各データテキストの最小 slop を、10 進数の文字列として返します。**-1** の値は一致なしを意味します。

- **ResStatus**

    **ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコードです。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由を示す理由です。この操作が成功した場合は空文字列のままです。

**例外:**

- **Error**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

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
