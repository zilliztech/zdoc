---
title: "グローバルクラスターへの接続 | Cloud"
slug: /connect-to-global-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "グローバルクラスターが稼働したら、エンドポイントと認証トークンを使用して接続します。このページでは、2 種類のエンドポイント、それぞれの使い分け、およびスイッチオーバーとフェイルオーバー時のルーティング動作について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-connect-to-global-cluster
sidebar_label: "グローバルクラスターへの接続"
sidebar_position: 81
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/connect-to-global-cluster/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Procedures from '@site/src/components/Procedures';

# グローバルクラスターへの接続

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Business Critical（SaaS）および BYOC デプロイメントでのみ利用できます。

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、サポートされているすべての AWS リージョンで利用できます。Google Cloud のリージョン `us-central1` および `us-east4` では、リクエストに応じて利用できます。この機能は Microsoft Azure では利用できません。

</FeatureNote>

グローバルクラスターが稼働したら、エンドポイントと認証トークンを使用して接続します。このページでは、2 種類のエンドポイント、それぞれの使い分け、およびスイッチオーバーとフェイルオーバー時のルーティング動作について説明します。

## エンドポイントの種類を選択する\{#choose-an-endpoint-type}

グローバルクラスターには、次の 2 つの接続方法があります。

- **グローバルエンドポイント**を使用する

- グローバルクラスター内のプライマリクラスターまたはセカンダリクラスターの**パブリックまたはプライベートエンドポイント**を使用する

次の表では、2 つの接続エンドポイントを比較します。

|  | **グローバルエンドポイント** | **プライマリまたはセカンダリクラスターのエンドポイント** |
| --- | --- | --- |
| **書き込みルーティング** | プライマリクラスターに自動的にルーティングされます。 | プライマリクラスターのパブリックエンドポイントのみが書き込みを受け付けます。 |
| **読み取りルーティング** | プライマリクラスターにルーティングされます。<br/>（レイテンシーに基づいて利用可能な最も近いクラスターへインテリジェントにルーティングする機能は、近日中にサポートされる予定です。） | 読み取りは、接続先の特定のクラスターで処理されます。 |
| **スイッチオーバー / フェイルオーバー** | 自動的に再ルーティングされます。コードの変更は不要です。 | 新しいプライマリを指すように接続を更新する必要があります。 |
| **Private Link** | サポートされていません（パブリックインターネットが必要です）。 | サポートされています。 |
| **最適な用途** | 自動フェイルオーバーとレイテンシーベースのルーティングを必要とする本番アプリケーション | 特定のクラスターへの直接アクセス（環境のレプリケーション、テスト、デバッグなど） |

<Admonition type="info" title="Notes">

本番ワークロードにはグローバルエンドポイントを使用することをお勧めします。これにより、スイッチオーバーまたはフェイルオーバー時にアプリケーションコードでエンドポイントの変更を処理する必要がなくなります。

</Admonition>

## エンドポイントとトークンを取得する\{#get-your-endpoint-and-token}


<Procedures>

1. グローバルクラスターまたはターゲットクラスターに移動します。

    - **グローバルエンドポイント**の場合は、**Global Cluster** ページに移動します。

    - **パブリックエンドポイント**の場合は、対象のプライマリクラスターまたはセカンダリクラスターの **Cluster Details** ページに移動します。

1. Connect カードで、**Global Endpoint** または **Public Endpoint** をコピーします。

    ![OPCTbMaYIoUXHKxDf0ycdMNBnze](https://zdoc-images.s3.us-west-2.amazonaws.com/opctbmayiouxhkxdf0ycdmnbnze.png "OPCTbMaYIoUXHKxDf0ycdMNBnze")

1. 認証トークンを準備します。認証トークンには、[API キー](./manage-api-keys) または [クラスター認証情報](/docs/cluster-credentials)（`username:password`）のいずれかを使用できます。

</Procedures>



## グローバルエンドポイントを使用して接続する\{#connect-using-the-global-endpoint}

グローバルエンドポイントは、グローバルクラスター内の現在のプライマリクラスターにリクエストを常にルーティングする単一の URL です。

スイッチオーバーまたはフェイルオーバーが発生すると、Zilliz Cloud は新しいプライマリクラスターを指すようにグローバルエンドポイントを自動的に更新します。これにより、クラスター URI を手動で変更することなく、アプリケーションは同じエンドポイントを使用し続けることができます。

Zilliz Cloud では、SDK と RESTful API の両方を使用してグローバルエンドポイントに接続できます。本番アプリケーションでは、SDK クライアントの使用をお勧めします。

<details>

<summary>RESTful API 接続よりも SDK 接続が推奨されるのはなぜですか？</summary>

SDK クライアントは、エンドポイントリスト、プライマリおよびセカンダリのロール、クラスターの状態など、グローバルクラスターのトポロジーを取得できます。この情報により、SDK クライアントはプライマリクラスターが変更されたときに迅速に対応できます。SDK クライアントは、今後、read/write 分割もサポートする予定です。この機能では、書き込みリクエストはプライマリクラスターにルーティングされ、対象となる読み取りリクエストはグローバルクラスタートポロジーに基づいてルーティングされます。

ただし、RESTful API 接続はグローバルクラスタートポロジー情報を保持しません。そのため、RESTful API 接続では、スイッチオーバーまたはフェイルオーバー後に新しいプライマリクラスターへの切り替えに時間がかかる場合があります。同じ理由で、RESTful API 接続では read/write 分割をサポートできません。

次の表では、SDK 接続と RESTful API 接続を比較します。

| **項目** | **SDK 接続** | **RESTful API 接続** |
| --- | --- | --- |
| 最適な用途 | ロール変更時の迅速な復旧と、将来の read/write 分割を必要とする本番アプリケーション。 | 軽量スクリプト、シンプルな REST 統合、単発の管理操作。 |
| トポロジーの認識 | エンドポイントリスト、プライマリおよびセカンダリのロール、クラスターの状態など、グローバルクラスタートポロジーを取得します。 | グローバルクラスタートポロジー情報を保持しません。 |
| プライマリ変更時の処理 | スイッチオーバーまたはフェイルオーバー後にプライマリクラスターが変更されると、通常は数秒以内に迅速に対応できます。 | クライアントがトポロジー情報を保持していないため、新しいプライマリへの切り替えに通常は数分かかる場合があります。 |
| read/write 分割 | ✅ 近日中にサポートされる予定です。 | ❌ サポートされていません。 |

</details>

### SDK バージョンを確認する\{#check-sdk-version}

グローバルクラスターに接続する前に、クラスターの Milvus バージョンと互換性のある SDK をインストールします。

Milvus 3.0.x と互換性のあるグローバルクラスターでは、[SDK 互換性表](./install-sdks) に次の SDK バージョンが記載されています。

| SDK | 互換バージョン |
| --- | --- |
| Python | `3.0.3` |
| Node.js | `3.0.6` |
| Java | `3.0.12` |
| Go | `3.0.0` |
| C++ | `3.0.4` |
| Rust | `3.0.3` |

### 接続ガイド\{#connection-guide}

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient

# Use the global endpoint for automatic routing
client = MilvusClient(
    uri="YOUR_GLOBAL_ENDPOINT",  # Global endpoint from the console
    token="YOUR_CLUSTER_TOKEN"   # API key or username:password
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.client.ConnectConfig;

// Use the global endpoint for automatic routing
ConnectConfig connectConfig = ConnectConfig.builder()
    .uri("YOUR_GLOBAL_ENDPOINT")  // Global endpoint from the console
    .token("YOUR_CLUSTER_TOKEN")  // API key or username:password
    .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "log"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Use the global endpoint for automatic routing
client, err := milvusclient.New(context.Background(), &milvusclient.ClientConfig{
    Address: "YOUR_GLOBAL_ENDPOINT", // Global endpoint from the console
    APIKey:  "YOUR_CLUSTER_TOKEN",   // API key or username:password
})
if err != nil {
    log.Fatal(err)
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::error::Result;
use milvus::v2::prelude::*;

// Use the global endpoint for automatic routing
let config = ConnectConfig::new().uri("YOUR_GLOBAL_ENDPOINT").token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;
```

</TabItem>

<TabItem value='c++'>

```c++
#include "milvus/MilvusClientV2.h"
#include <iostream>

// Use the global endpoint for automatic routing
auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_GLOBAL_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from "@zilliz/milvus2-sdk-node";

// Use the global endpoint for automatic routing
const client = new MilvusClient({
    address: "YOUR_GLOBAL_ENDPOINT",  // Global endpoint from the console
    token: "YOUR_CLUSTER_TOKEN"  // API key or username:password
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Collection;
using Milvus.Client.V2.Requests.Dml;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Types;

// Use the global endpoint for automatic routing
var client = new MilvusClientV2(new ConnectConfig
{
    Uri = "YOUR_GLOBAL_ENDPOINT",  // Global endpoint from the console
    ApiKey = "YOUR_CLUSTER_TOKEN"  // API key or username:password
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "YOUR_GLOBAL_ENDPOINT/v2/vectordb/collections/list" \
  --header "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
  --header "Content-Type: application/json" \
  -d '{}'
```

</TabItem>
</Tabs>

## パブリックエンドポイントを使用して接続する\{#connect-using-a-public-endpoint}

グローバルクラスター内の各クラスターには、独自のパブリックエンドポイントがあります。特定のクラスターを直接対象とする必要がある場合に使用します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient

# Connect directly to a specific cluster
client = MilvusClient(
    uri="YOUR_CLUSTER_PUBLIC_ENDPOINT",  # Public endpoint of a specific cluster
    token="YOUR_CLUSTER_TOKEN"   # API key or username:password
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.client.ConnectConfig;

// Connect directly to a specific cluster
ConnectConfig connectConfig = ConnectConfig.builder()
    .uri("YOUR_CLUSTER_PUBLIC_ENDPOINT")  // Public endpoint of a specific cluster
    .token("YOUR_CLUSTER_TOKEN")  // API key or username:password
    .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);
```

</TabItem>

<TabItem value='go'>

```go
// Connect directly to a specific cluster
client, err := milvusclient.New(context.Background(), &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_PUBLIC_ENDPOINT", // Public endpoint of a specific cluster
    APIKey:  "YOUR_CLUSTER_TOKEN",           // API key or username:password
})
if err != nil {
    log.Fatal(err)
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::error::Result;
use milvus::v2::prelude::*;

// Connect directly to a specific cluster
let config = ConnectConfig::new().uri("YOUR_CLUSTER_PUBLIC_ENDPOINT").token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;
```

</TabItem>

<TabItem value='c++'>

```c++
#include "milvus/MilvusClientV2.h"
#include <iostream>

// Connect directly to a specific cluster
auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_PUBLIC_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from "@zilliz/milvus2-sdk-node";

// Connect directly to a specific cluster
const client = new MilvusClient({
    address: "YOUR_CLUSTER_PUBLIC_ENDPOINT",  // Public endpoint of a specific cluster
    token: "YOUR_CLUSTER_TOKEN"  // API key or username:password
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Collection;
using Milvus.Client.V2.Requests.Dml;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Types;

// Connect directly to a specific cluster
var client = new MilvusClientV2(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_PUBLIC_ENDPOINT",  // Public endpoint of a specific cluster
    ApiKey = "YOUR_CLUSTER_TOKEN" // API key or username:password
});
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "YOUR_CLUSTER_PUBLIC_ENDPOINT/v2/vectordb/collections/list" \
  --header "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
  --header "Content-Type: application/json" \
  -d '{}'
```

</TabItem>
</Tabs>

<Admonition type="info" title="Notes">

パブリックエンドポイントを使用する場合、書き込み操作を受け付けるのはプライマリクラスターのパブリックエンドポイントのみです。セカンダリクラスターのパブリックエンドポイントへの書き込みは失敗します。

</Admonition>

## ルーティング動作\{#routing-behavior}

### 通常運用時\{#during-normal-operation}

| **リクエストの種類** | **グローバルエンドポイント** | **パブリックエンドポイント** |
| --- | --- | --- |
| 書き込み（insert、upsert、delete） | プライマリクラスターにルーティングされます。 | プライマリクラスターのエンドポイントでのみ受け付けられます。 |
| 読み取り（search、query） | プライマリクラスターにルーティングされます。<br/>（レイテンシーに基づいて利用可能な最も近いクラスターへインテリジェントにルーティングする機能は、近日中にサポートされる予定です。） | 接続先の特定のクラスターによって処理されます。 |

### スイッチオーバー / フェイルオーバー中および完了後\{#during-and-after-switchover-failover}

| **シナリオ** | **グローバルエンドポイント** | **パブリックエンドポイント** |
| --- | --- | --- |
| スイッチオーバー実行中 | 書き込みは一時的に停止し、その後、新しいプライマリで再開します。読み取りは継続します。 | エンドポイントに変更はありません。以前のプライマリはセカンダリになります。 |
| フェイルオーバー実行中 | 新しいプライマリが昇格するまで書き込みを利用できません。読み取りはセカンダリで継続します。 | 以前のプライマリのエンドポイントに到達できなくなります。 |
| 完了後 | 新しいプライマリに自動的にルーティングされます。コードの変更は不要です。 | 書き込みには新しいプライマリのパブリックエンドポイントを使用するようにコードを更新します。 |

### SDK の自動再接続\{#sdk-automatic-reconnection}

グローバルエンドポイントを使用する場合、Zilliz Cloud SDK はスイッチオーバーおよびフェイルオーバー中のエンドポイントの再ルーティングを処理します。アプリケーション側でルーティング変更自体に対する再試行ロジックを実装する必要はありません。ただし、切り替えの瞬間に処理中だった書き込みでは一時的なエラーが発生する場合があります。このような場合は、アプリケーションの標準的な再試行ロジックで処理されます。
