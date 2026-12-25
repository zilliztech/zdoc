---
title: "upload() | Cloud"
slug: /cloud-sdk/services/volumes/upload
sidebar_label: "upload()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ローカルファイルまたはディレクトリを管理ボリュームにアップロードします。マルチパート転送とリトライをサポートします。 | Cloud"
sidebar_position: 494
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# upload()

ローカルファイルまたはディレクトリを管理ボリュームにアップロードします。マルチパート転送とリトライをサポートします。

``exact_path`` を省略した場合、アップロードの動作は ``zilliz volume cp`` および ``s3 cp`` の末尾スラッシュの規約に従います。単一のファイルが、末尾に ``/`` がない空でないターゲット（たとえば ``"volume://vol/dir/file.parquet"`` や ``remote_path="dir/file.parquet"``）にアップロードされると、ファイルはその正確なオブジェクトキーに直接書き込まれます。反対に、空のターゲット、``/`` で終わるターゲット（``"dir/"``）、またはディレクトリのソースでは、``remote_path`` がディレクトリプレフィックスとして扱われます。推論された動作を上書きするには、``exact_path=True`` または ``exact_path=False`` を設定します。

## Request syntax\{#request-syntax}

```python
upload(
    volume_name: str,
    source: str | os.PathLike[str],
    remote_path: str = '',
    exact_path: bool | None = None,
    concurrency: int = 5,
    part_size: int = 0,
    policy: str = 'skip-if-same-size',
    max_retries: int = 5,
    retry_interval: float = 5,
    on_bytes: Callable[[int], None] | None = None,
    options: UploadOptions | None = None,
    storage_endpoint_override: str | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**

    アップロードされたコンテンツを受け取る対象ボリュームの名前。
- **source** (*str | os.PathLike[str]*) -

    **[REQUIRED]**

    アップロードするローカルファイルまたはディレクトリのパス。
- **remote_path** (*str*) -

    ローカルファイルまたはディレクトリのアップロード先となる、対象ボリューム内のパス。
- **exact_path** (*bool | None*) -

    設定すると、アップロードのオブジェクトキー完全一致セマンティクス（`True`）またはディレクトリプレフィックスセマンティクス（`False`）を選択します。
- **concurrency** (*int*) -

    同時に処理されるアップロードパートの最大数。
- **part_size** (*int*) -

    各マルチパートアップロードパートのサイズ（バイト）。0を指定するとデフォルトが選択されます。
- **policy** (*str*) -

    アップロード時の競合処理ポリシー（`skip-if-same-size`や`overwrite`など）。
- **max_retries** (*int*) -

    アップロード操作の再試行回数の上限。
- **retry_interval** (*float*) -

    失敗したアップロード試行の各再試行前の待機時間（秒）。
- **on_bytes** (*Callable[[int], None] | None*) -

    アップロード済みバイト数を渡して進捗を報告する、任意のコールバック。
- **options** (*UploadOptions | None*) -

    任意の `UploadOptions` バンドル。指定された場合、個別のアップロード調整パラメータより優先されます。
- **storage_endpoint_override** (*str | None*) -

    このアップロードのデフォルトエンドポイントを上書きする、任意のストレージエンドポイント。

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

*dict[str, Any]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.volumes.upload(
        "incoming",
        "./local_datasets",
        remote_path="datasets/v1",
        policy="skip-if-same-size",
        concurrency=5,
    )
```
