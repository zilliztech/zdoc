---
title: "hybrid_search() | Cloud"
slug: /cloud-sdk/services/milvus/vectors/hybrid_search
sidebar_label: "hybrid_search()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "複数のベクトルフィールドに対してハイブリッド検索を実行し、結果を再ランク付けします。 | Cloud"
sidebar_position: 378
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# hybrid_search()

複数のベクトルフィールドに対してハイブリッド検索を実行し、結果を再ランク付けします。

## Request syntax\{#request-syntax}

```python
hybrid_search(
    collection_name: str | None = None,
    search: Sequence[Mapping[str, Any]] | None = None,
    rerank: Mapping[str, Any] | None = None,
    limit: int | None = None,
    output_fields: Sequence[str] | None = None,
    partition_names: Sequence[str] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str | None*) -

    ハイブリッド検索を実行するコレクションの名前。
- **search** (*Sequence[Mapping[str, Any]] | None*) -

    ハイブリッド検索リクエストのコレクション。ベクターフィールドごとに1つのマッピングを持ちます。
- **rerank** (*Mapping[str, Any] | None*) -

    ハイブリッド検索で検索結果を再ランク付けする方法を制御する設定。
- **limit** (*int | None*) -

    ハイブリッド検索が返す結果の数を上限設定します。
- **output_fields** (*Sequence[str] | None*) -

    検索が返す各エンティティに含まれるフィールド。
- **partition_names** (*Sequence[str] | None*) -

    ハイブリッド検索の対象に含めるパーティションの名前。
- **options** -

    基盤となるMilvus REST操作に渡される追加のキーワード引数。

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
    result = client.milvus.vectors.hybrid_search(
        collection_name="my_collection",
        search=[{"data": [[0.1, 0.2, 0.3, 0.4]], "anns_field": "vector", "params": {"metric_type": "COSINE"}}],
        rerank={"strategy": "rrf", "params": {"k": 60}},
        limit=5,
        output_fields=["text"],
    )
```
