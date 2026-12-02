---
title: "BulkImport | Rust"
slug: /rust/rust/DataImport-BulkImport
sidebar_label: "BulkImport"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`BulkImport` 構造体は、Milvus の一括インポート REST エンドポイント用の非同期クライアントです。`BulkImport::new()` で作成し、そのメソッドを使用してインポートジョブの作成、コミット、中止、ジョブの一覧表示、進行状況の監視を行います。作成操作は一括インポートとも呼ばれます。 | Rust"
type: origin
token: shared-DataImport-BulkImport
displayed_sidebar: rustSidebar

---

# BulkImport

`BulkImport` 構造体は、Milvus の一括インポート REST エンドポイント用の非同期クライアントです。`BulkImport::new()` で作成し、そのメソッドを使用してインポートジョブの作成、コミット、中止、ジョブの一覧表示、進行状況の監視を行います。作成操作は一括インポートとも呼ばれます。

```rust
pub struct BulkImport
```

## コンストラクター\{#constructor}

指定された設定から一括インポート REST クライアントを構築します。

```rust
pub fn new(config: &BulkImportConfig) -> Result<Self>
```

**パラメーター:**

- `config: &BulkImportConfig`

    一括インポート REST クライアントの接続設定です。`url` は、ホストを含み、クエリ文字列やフラグメントを含まない有効な `http` または `https` URL である必要があります。TLS 関連のフィールドはまとめて検証されます。

**戻り値の型:**

*Result\<BulkImport\>*

**戻り値:**

成功した場合は `BulkImport` クライアントを返し、設定が無効な場合は `Error` を返します。

## BulkImportConfig\{#bulkimportconfig}

一括インポート REST クライアントの接続設定です。

```rust
pub struct BulkImportConfig
```

**パラメーター:**

- `url: String`

    Milvus の一括インポート REST エンドポイントのベース URL です。必須です。

- `api_key: String`

    `Authorization` ヘッダーで `Bearer` トークンとして送信される API キーです。

- `timeout: Duration`

    各 HTTP リクエストの全体的なタイムアウトです。0 の期間を指定すると、クライアント側のリクエストタイムアウトが無効になります。デフォルトは 20 秒です。

- `verify_tls: bool`

    サーバーの TLS 証明書を検証するかどうかです。デフォルトは `true` です。

- `ca_certificate_path: Option<PathBuf>`

    サーバーの検証に使用する PEM CA 証明書へのパスです。TLS 検証を無効にした設定とは併用できません。

- `client_identity_path: Option<PathBuf>`

    クライアント証明書と秘密鍵を含む 1つの PEM ファイルへのパスです。クライアント証明書または秘密鍵のパスを個別に指定する設定とは併用できません。

- `client_certificate_path: Option<PathBuf>`

    クライアントの PEM 証明書へのパスです。`client_private_key_path` と組み合わせて使用します。

- `client_private_key_path: Option<PathBuf>`

    クライアントの PEM 秘密鍵へのパスです。`client_certificate_path` と組み合わせて使用します。

## メソッド\{#methods}

### BulkImport()\{#bulkimport}

一括インポートジョブを作成します。

```rust
pub async fn bulk_import(&self, request: BulkImportRequest) -> Result<BulkImportResponse>
```

リクエストでは、次のいずれか 1つのインポートモードだけを選択します。`files` を使用するオープンソース Milvus、`object_urls`（または非推奨の単数形 `object_url`）を使用する Zilliz Cloud オブジェクトストレージ、または `volume_name` と `data_paths` を使用する Zilliz Cloud ボリュームです。

**リクエストフィールド:**

- `database_name: String`

    コレクションを格納するデータベースの名前です。

- `collection_name: String`

    対象コレクションの名前です。必須です。

- `partition_name: String`

    対象パーティションの名前です。

- `files: Vec<Vec<String>>`

    オープンソース Milvus のデプロイから参照できるローカルまたはオブジェクトストレージのパスを、インポートごとにグループ化したものです。

- `object_url: String`

    **Zilliz Cloud のみ。** 非推奨の単数形のオブジェクト URL です。`object_urls` の使用を推奨します。

- `object_urls: Vec<Vec<String>>`

    **Zilliz Cloud のみ。** インポートするファイルのオブジェクト URL を、インポートごとにグループ化したものです。

- `cluster_id: String`

    **Zilliz Cloud のみ。** 対象デプロイのクラスター ID です。接続先のデプロイが対象の場合は省略できます。`project_id` および `region_id` と組み合わせることはできません。

- `project_id: String`

    **Zilliz Cloud のみ。** 対象デプロイのプロジェクト ID です。`cluster_id` の代替として、`region_id` と一緒に指定する必要があります。

- `region_id: String`

    **Zilliz Cloud のみ。** 対象デプロイのリージョン ID です。`cluster_id` の代替として、`project_id` と一緒に指定する必要があります。

- `access_key: String`

    **Zilliz Cloud のみ。** オブジェクト URL インポート用のオブジェクトストレージのアクセスキーです。`secret_key` と一緒に指定する必要があります。

- `secret_key: String`

    **Zilliz Cloud のみ。** オブジェクト URL インポート用のオブジェクトストレージの秘密鍵です。`access_key` と一緒に指定する必要があります。

- `token: String`

    **Zilliz Cloud のみ。** オブジェクト URL インポート用のオブジェクトストレージのセッショントークンです。

- `volume_name: String`

    **Zilliz Cloud のみ。** ボリューム名です。ボリュームインポートでは必須です。

- `data_paths: Vec<Vec<String>>`

    **Zilliz Cloud のみ。** インポートするボリューム内のデータパスを、インポートごとにグループ化したものです。

- `options: HashMap<String, Value>`

    `auto_commit` などの追加のインポートオプションです。RLS が有効なコレクションへのインポートでは、`rls_principal()` と `skip_rls()` を使用して行レベルセキュリティのオプションを設定します。

    リクエストは、これら 2つのオプション用のアクセサーとして `rls_principal()` と `should_skip_rls()` を公開します。

**戻り値の型:**

*Result\<BulkImportResponse\>*

**戻り値:**

一括インポートエンドポイントのレスポンスを含む **[BulkImportResponse](./DataImport-BulkImportResponse)** オブジェクトです。操作が失敗した場合は `Error` を返します。そのメソッドについては、[BulkImportResponse](./DataImport-BulkImportResponse) を参照してください。

### ListImportJobs()\{#listimportjobs}

対象デプロイから参照できる一括インポートジョブを一覧表示します。

```rust
pub async fn list_import_jobs(&self, request: ListImportJobsRequest) -> Result<BulkImportResponse>
```

リクエストフィールド、レスポンスの内容、例については、[list_import_jobs](./DataImport-list_import_jobs) を参照してください。

### GetImportProgress()\{#getimportprogress}

1つの一括インポートジョブの現在の状態と進行状況を取得します。

```rust
pub async fn get_import_progress(&self, request: GetImportProgressRequest) -> Result<BulkImportResponse>
```

`DescribeImportRequest` は `GetImportProgressRequest` のエイリアスです。リクエストフィールド、レスポンスの内容、例については、[get_import_progress](./DataImport-get_import_progress) を参照してください。

### CommitImport()\{#commitimport}

すべてのデータファイルがアップロードされ、フラッシュされた後に、一括インポートジョブをコミットします。

```rust
pub async fn commit_import(&self, request: DescribeImportRequest) -> Result<BulkImportResponse>
```

リクエストフィールド、レスポンスの内容、例については、[commit_import](./DataImport-commit_import) を参照してください。

### AbortImport()\{#abortimport}

一括インポートジョブを中止します。

```rust
pub async fn abort_import(&self, request: DescribeImportRequest) -> Result<BulkImportResponse>
```

リクエストフィールド、レスポンスの内容、例については、[abort_import](./DataImport-abort_import) を参照してください。

## 例\{#example}

```rust
let bulk = BulkImport::new(
    &BulkImportConfig::new()
        .url("YOUR_CLUSTER_ENDPOINT")
        .api_key("YOUR_CLUSTER_TOKEN"),
)?;
```
