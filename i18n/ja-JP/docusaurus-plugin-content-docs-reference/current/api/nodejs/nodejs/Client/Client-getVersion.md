---
title: "getVersion() | Node.js"
slug: /node/node/Client-getVersion
sidebar_label: "getVersion()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は Milvus server のバージョン情報を返します。 | Node.js"
type: docx
token: WA81dokeYotwt9xAiKKcaaIpnxc
sidebar_position: 8
keywords: 
  - ベクトル データベース example
  - rag ベクトル データベース
  - what is ベクトル db
  - what are ベクトル データベース
  - zilliz
  - zilliz cloud
  - cloud
  - getVersion()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getVersion()

この操作は Milvus server のバージョン情報を返します。

```javascript
await milvusClient.getVersion()
```

**戻り値:**

*Promise&lt;GetVersionResponse&gt;*

このメソッドは、**GetVersionResponse** オブジェクトに解決される promise を返します。

```javascript
{
    version: string
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **version** (*string*) -

    Milvus server のセマンティックバージョン（例: **"v3.0.0"**）。

</NextChannel>

<NextChannel action="include">

- **version** (*string*)

    Milvus server のセマンティックバージョン（例: **"v3.0.0"**）。

</NextChannel>

**例外:**

- **Error**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const res = await client.getVersion();
console.log(res.version); // "2.6.9"
```
