---
title: "read_milvus() | Cloud"
slug: /cloud-sdk/services/ray/read_milvus
sidebar_label: "read_milvus()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "名前付きスナップショットを読み取り、接続済みの Ray クラスター上で ``transform(dataset)`` を実行します。 | Cloud"
sidebar_position: 498
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# read_milvus()

名前付きスナップショットを読み取り、接続済みの Ray クラスター上で ``transform(dataset)`` を実行します。

サービスは、現在の権限と接続先クラスターの読み取り許可に基づいてスナップショットを解決します。クラスターはそのワークロード ID を使用して、解決されたファイルを読み取ります。件数やサンプルなど、小さいシリアライズ可能な結果を返してください。

``ARRAY<STRUCT>``（``struct_array_fields``）を含むコレクションは現在サポートされていません。

## Request syntax\{#request-syntax}

```python
read_milvus(
    instance_id: str,
    collection_name: str,
    snapshot_name: str,
    transform: Callable[[Dataset], _R],
    db_name: str = 'default',
    columns: list[str] | None = None,
    filter: str | None = None,
) -> _R
```

**PARAMETERS:**

- **instance_id** (*str*) -

    **[REQUIRED]**

    `instance_id` 引数。
- **collection_name** (*str*) -

    **[REQUIRED]**

    コレクションの名前。
- **snapshot_name** (*str*) -

    **[REQUIRED]**

    スナップショット名。
- **transform** (*Callable[[Dataset], _R]*) -

    **[REQUIRED]**

    `transform` 引数。
- **db_name** (*str*) -

    データベースの名前。
- **columns** (*list[str] | None*) -

    `columns` 引数。
- **filter** (*str | None*) -

    スカラーのブールフィルタ式。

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

*_R*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.ray.read_milvus(
        instance_id="",
        collection_name="my_collection",
        snapshot_name="my_snapshot",
        transform=None,
    )
```
