---
title: "getClientTelemetry() | Node.js"
slug: /node/node/Client-getClientTelemetry
sidebar_label: "getClientTelemetry()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "接続中のクライアントを一覧表示し、必要に応じて集計されたテレメトリーメトリクスも表示します。 | Node.js"
type: origin
token: shared-Client-getClientTelemetry
sidebar_position: 3
keywords: 
  - getClientTelemetry
  - クライアントテレメトリー
  - メトリクス
  - client_id
  - MilvusClient
displayed_sidebar: nodeSidebar

---

# getClientTelemetry()

この操作は、接続中のクライアントを一覧表示し、必要に応じて集計されたテレメトリーメトリクスも返します。

クライアントは、最初のテレメトリーハートビートを報告した後、レスポンスに表示されます（クライアントでテレメトリーが無効になっていない限り、デフォルトでは 10 秒ごと）。この操作は、サーバーで認可が有効になっている場合、root 接続が必要であり、接続時に確立されたテレメトリートランスポートを経由します。テレメトリエンドポイントを公開していないサーバーでは、`telemetry client is not connected` エラーで失敗します。

```javascript
await milvusClient.getClientTelemetry(data?: GetClientTelemetryReq)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.getClientTelemetry({
    database?: string,
    client_id?: string,
    include_metrics?: boolean,
    timeout?: number,
})
```

**パラメーター:**

- **データベース** (*string*)

    クライアントをフィルターするデータベースの名前です。省略可能です。

- **client_id** (*string*)

    検索するクライアントの ID です。省略可能です。

    クライアントは自身の ID を生成します。ID は、クライアントの `telemetry` 設定に構成された安定した `clientId` か、クライアントが再起動するたびに変わるランダムに生成された UUID です。ID は、クライアントのテレメトリーハートビートの `client_info.reserved` マップを通じてサーバーに報告されます。再起動をまたいでクライアントを確実に指定するには、そのクライアントに安定した `clientId` を構成します。接続中のクライアントの ID を検出するには、フィルターなしでこの操作を呼び出し、返された各クライアントの `reserved` マップにある `client_id` エントリーを読み取ります。

- **include_metrics** (*boolean*)

    レスポンスにテレメトリーメトリクスを含めるかどうかです。省略可能です。

- **timeout** (*number*)

    RPC に許可する時間をミリ秒単位で指定するオプションです。`undefined` に設定した場合、クライアントはサーバーが応答するかエラーが発生するまで待機し続けます。デフォルトは `undefined` です。

**戻り値:**

*Promise&lt;GetClientTelemetryResponse&gt;*

このメソッドは、**GetClientTelemetryResponse** オブジェクトに解決される Promise を返します。

```javascript
{
    status:  ResStatus,
    clients: ClientTelemetryInfo[],
    aggregated: ClientTelemetryMetrics | null
}
```

**パラメーター:**

- **clients** (*ClientTelemetryInfo[]*)

    接続中の各クライアントから報告されたテレメトリー情報です。各エントリーには、次のメンバーがあります。

    - **client_info** (*\{ sdk_type: string, sdk_version: string, local_time: string, user: string, host: string, reserved: Record&lt;string, string&gt; }* | *null*)

        SDK から報告されたクライアントメタデータです。`reserved` マップには、ハートビートで報告されたクライアントの識別情報である `client_id`、`client_id_stable`（クライアントが安定した ID を構成したかどうか）、および `db_name` が含まれます。

    - **last_heartbeat_time** (*string*)

        クライアントの最後のハートビートの時刻です。

    - **status** (*string*)

        クライアントの現在のステータスです。

    - **データベース** (*string[]*)

        クライアントがアクセスしたデータベースです。

    - **metrics** (*\{ operation: string, global: ClientTelemetryMetrics | null, collection_metrics: Record&lt;string, ClientTelemetryMetrics&gt; }[]*)

        操作ごとおよびコレクションごとのテレメトリーメトリクスです。

- **aggregated** (*ClientTelemetryMetrics* | *null*)

    一覧に含まれるクライアント全体の集計テレメトリーメトリクスです。各 **ClientTelemetryMetrics** エントリーには、`request_count`、`success_count`、`error_count` の各カウンターが 10 進数の文字列として含まれ、さらに追加のメトリクスフィールドも含まれます。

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

const res = await client.getClientTelemetry({
    include_metrics: true,
});
for (const c of res.clients) {
    console.log(c.client_info?.reserved?.client_id, c.status);
}
```
