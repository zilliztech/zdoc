---
title: "create_dedicated() | Cloud"
slug: /cloud-sdk/services/clusters/create_dedicated
sidebar_label: "create_dedicated()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`POST /v2/clusters/createDedicated` を介して専用クラスターを作成します。 | Cloud"
sidebar_position: 69
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_dedicated()

`POST /v2/clusters/createDedicated` を介して専用クラスターを作成します。

## Request syntax\{#request-syntax}

```python
create_dedicated(
    cluster_name: str,
    project_id: str,
    cu_type: str,
    region_id: str | None = None,
    description: str | None = None,
    plan: str | None = None,
    cu_size: int | None = None,
    replica: int | None = None,
    autoscaling: Mapping[str, Any] | None = None,
    labels: Mapping[str, Any] | None = None,
    bucket_info: Mapping[str, Any] | None = None,
    key_identifier: str | None = None,
    version: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/createDedicated`

**PARAMETERS:**

- **cluster_name** (*str*) -

    **[REQUIRED]**

    作成するクラスターの名前。
- **project_id** (*str*) -

    **[REQUIRED]**

    クラスターの作成時に使用する Zilliz Cloud プロジェクト識別子。
- **cu_type** (*str*) -

    **[REQUIRED]**

    クラスターに使用するコンピュートユニット（CU）タイプ。
- **region_id** (*str | None*) -

    クラウドリージョンの識別子（例: `aws-us-west-2`）。
- **description** (*str | None*) -

    クラスターの任意の説明。
- **plan** (*str | None*) -

    プロジェクトに関連付けられたサブスクリプションプラン。
- **cu_size** (*int | None*) -

    クラスターのコンピュートユニット（CU）サイズ。
- **replica** (*int | None*) -

    クラスターに構成されたレプリカ数。
- **autoscaling** (*Mapping[str, Any] | None*) -

    クラスターに適用されるオートスケーリング設定。
- **labels** (*Mapping[str, Any] | None*) -

    クラスターに適用するラベル。
- **bucket_info** (*Mapping[str, Any] | None*) -

    カスタムバケットの設定。
- **key_identifier** (*str | None*) -

    Cloud KMS キーの識別子。
- **version** (*Mapping[str, Any] | None*) -

    クラスターのバージョン選択または関連するバージョンメタデータ。

**TRANSPORT PARAMETERS:**

トランスポート用のキーワード引数は上記のパラメータ一覧から省略されています。メソッドシグネチャに、そのメソッドが受け付ける引数が示されています。

- **extra_query** (*Mapping[str, Any] | None*) -

    リクエストクエリにマージされる追加のクエリ文字列パラメータ。リージョンプレーン操作では、クライアントの `project_id` または `region_id` と競合する値は `ContextMismatchError` を発生させます。
- **extra_body** (*Mapping[str, Any] | None*) -

    ボディを送信する操作で、リクエストボディにマージされる追加の JSON ボディフィールド。
- **extra_headers** (*Mapping[str, str] | None*) -

    リクエストヘッダーにマージされる追加の HTTP ヘッダー。
- **return_raw** (*bool*) -

    アンラップされた `data` ペイロードではなく、完全なレスポンスエンベロープ（`code` と `data`）を返します。`iter_*` ヘルパーでは受け付けられません。
- **timeout** (*float | tuple[float, float] | None*) -

    リクエストのタイムアウト（秒単位）（`(connect, read)` タプルまたは単一の値）。connect ヘルパーでは、基盤となるクライアントに渡されます。`None` の場合はクライアントのデフォルト（HTTP では `(10.0, 60.0)`、SSE リクエストでは `(10.0, 310.0)`）が使用されます。`poll_interval` も受け付けるポーリングヘルパーでは、`timeout` が待機全体を制限し、`request_timeout` が各 HTTP リクエストを制限します。
- **max_pages** (*int*) -

    `iter_*` ヘルパーがたどるページの最大数。
- **poll_interval** (*float*) -

    終了状態を待機するヘルパーで、ステータスポーリング間の遅延（秒）。
- **stream** (*bool*) -

    ストリーミングメソッドでストリーミングレスポンスを要求します。

HTTP `GET` リクエストは、タイムアウト、接続エラー、および HTTP `500`/`502`/`503`/`504` の場合に、指数バックオフ（`0.5s`、`1.0s`）で最大 3 回試行されるまで再試行されます。その他のメソッドは自動的には再試行されません。

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.clusters.create_dedicated(
        cluster_name="my-cluster",
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        cu_type="Performance-optimized",
        region_id="aws-us-west-2",
        plan="Standard",
        cu_size=8,
        replica=1,
    )
```
