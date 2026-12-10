---
title: "スキーマ | Go"
slug: /go/go/Collection-Schema
sidebar_label: "スキーマ"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "スキーマインスタンスは、Milvus v3 のコレクションスキーマを定義し、struct-array フィールドを検証し、外部コレクションソースの設定をサポートします。struct-array のデコードでは null 許容状態が保持され、親に `maxcapacity` がない場合はサブフィールドから復元されます。`ExternalSource` と `ExternalSpec` は、外部コレクションのストレージと設定を記述します。 | Go"
type: docx
token: Du2ZdjCWIorDg4xdwercNnYgnJb
sidebar_position: 23
keywords: 
  - 密な埋め込み
  - Faiss ベクトルデータベース
  - Chroma ベクトルデータベース
  - NLP 検索
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - スキーマ
  - gov230
displayed_sidebar: goSidebar

---

# スキーマ

Milvus v3 のコレクションスキーマを定義し、struct-array フィールドを検証し、外部コレクションソースの設定をサポートします。

```go
type Schema struct {
    CollectionName string
    Description string
    AutoID bool
    Fields []*Field
    EnableDynamicField bool
    Functions []*Function
    ExternalSource string
    ExternalSpec string
}
```

## リクエスト構文\{#request-syntax}

空のコレクションスキーマを作成します。

```go
entity.NewSchema()
```

**メソッド：**

- `WithName(name string) *Schema`

    コレクション名を設定します。

- `WithDescription(desc string) *Schema`

    コレクションの説明を設定します。

- `WithAutoID(autoID bool) *Schema`

    Milvus が主キーを自動生成するかどうかを設定します。

- `WithDynamicFieldEnabled(dynamicEnabled bool) *Schema`

    動的フィールドを有効または無効にします。

- `WithExternalSource(externalSource string) *Schema`

    ソースデータ URI を設定します。これは AWS S3 オブジェクトパスに類似しています。

- `WithExternalSpec(externalSpec string) *Schema`

    外部ソース設定を JSON として設定します。外部ソース仕様は、一連の補助パラメーターです。

    - **format** (*string*)

        対象のソースデータファイルの形式です。

        使用可能な値は `parquet`、`vortex`、`lance-table`、`iceberg-table`、`milvus-table` です。`milvus-table` の場合は、`externalSource` を Milvus スナップショットメタデータ JSON パス（例：`s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`）に設定します。

    - **extfs** (*string*)

        文字列化された JSON 構造の外部ファイルシステム設定です。

        使用可能なオプションは以下の通りです。

        - **access_key_id** (*string*)

            オブジェクトストレージサービスのアクセスキー ID です。

        - **access_key_val** (*string*)

            オブジェクトストレージサービスのアクセスキー値です。

        - **cloud_provider** (*string*)

            オブジェクトストレージサービスのクラウドプロバイダーです。

        - **region** (*string*)

            オブジェクトストレージサービスのリージョンです。

        - **use_iam** (*string*)

            バケットアクセス認証に AWS IAM を使用するかどうかです。

            使用可能な値は `"true"` または `"false"` です。

        - **iam_endpoint** (*string*)

            AWS IAM STS エンドポイントです。

        - **use_ssl** (*string*)

            SSL を使用してオブジェクトストレージバケットにアクセスするかどうかです。

            使用可能な値は `"true"` または `"false"` です。

        - **use_virtual_host** (*string*)

            バケットアクセスに仮想ホスティングを使用するかどうかです。

            詳細は、[この記事](https://docs.aws.amazon.com/AmazonS3/latest/userguide/VirtualHosting.html) を参照してください。

        - **storage_type** (*string*)

            ストレージタイプです。使用可能な値は `remote` です。

        - **role_arn** (*string*)

            バケット所有者から取得する AWS IAM ロール ARN です。

        - **external_id** (*string*)

            バケット所有者から取得する外部 ID です。

        - **load_frequency** (*string*)

            Milvus が一時的な認証情報を取得する間隔（秒）です。

- `WithField(field *[Field](Field.md)) *Schema`

    スキーマにフィールド定義を追加します。

- `WithFunction(function *[Function](Function.md)) *Schema`

    スキーマに組み込み関数定義を追加します。

- `Validate() error`

    struct-array のサブフィールドを検証し、サポートされていないネストまたはトップレベル専用フラグに対してエラーを返します。

- `PKFieldName() string`

    主キーのフィールド名を返します。

- `PKField() *[Field](Field.md)`

    主キーのフィールド定義を返します。

**戻り値の型：**

*スキーマ*

**戻り値：**

フィールド定義、関数、動的フィールド設定を含む、コレクションのスキーマを表します。

- **CollectionName** (*string*)

    コレクション名を格納します。

- **Description** (*string*)

    コレクションの説明を格納します。

- **AutoID** (*bool*)

    Milvus が主キーを自動生成するかどうかを示します。

- **Fields** (*[]*[Field](./Collection-Field)*)

    コレクションのフィールド定義を含みます。

- **EnableDynamicField** (*bool*)

    動的フィールドが有効かどうかを示します。

- **Functions** (*[]*[Function](./Collection-Function)*)

    組み込み関数定義を含みます。

- **ExternalSource** (*string*)

    外部データソース（例："s3://bucket/path"）です。

- **ExternalSpec** (*string*)

    外部ソース設定（JSON）です。

## 例\{#example}

スキーマの使用例を示します。

```go
import (
	"fmt"

	"github.com/milvus-io/milvus/client/v3/entity"
)

structSchema := entity.NewStructSchema().
	WithField(entity.NewField().WithName("embedding").WithDataType(entity.FieldTypeFloatVector).WithDim(8))

schema := entity.NewSchema().
	WithField(entity.NewField().WithName("chunks").WithDataType(entity.FieldTypeArray).WithElementType(entity.FieldTypeStruct).WithStructSchema(structSchema))

err := schema.Validate()
fmt.Println(err)
```

## 注記\{#notes}

- struct-array のデコードでは null 許容状態が保持され、親にそれがない場合はサブフィールドから `max_capacity` が復元されます。

- `ExternalSource` と `ExternalSpec` は、外部コレクションのストレージと設定を記述します。
