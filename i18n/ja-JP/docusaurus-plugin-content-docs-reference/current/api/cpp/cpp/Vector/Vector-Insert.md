---
title: "Insert() | C++"
slug: /cpp/cpp/Vector-Insert
sidebar_label: "Insert()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "コレクションにデータを挿入します。列ベースのデータまたは行ベースのデータを入力できます。 | C++"
type: docx
token: MI1HdCRUbo7J60xbMsic3P9qnIb
sidebar_position: 4
keywords: 
  - ベクトル次元
  - ANN 検索
  - ベクトル埋め込みとは
  - ベクトルデータベースのチュートリアル
  - zilliz
  - zilliz cloud
  - クラウド
  - Insert()
  - cppv30
displayed_sidebar: cppSidebar

---

# Insert()

コレクションにデータを挿入します。列ベースまたは行ベースのデータを入力できます。

```cpp
Status Insert(const InsertRequest& request, InsertResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = InsertRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionName(partition_name)
    .WithColumnsData(columns_data)
    .AddColumnData(column_data)
    .WithRowsData(rows_data)
    .AddRowData(row_data);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースを使用します。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースを使用します。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithPartitionName(const std::string& partition_name)`

    パーティション名を設定します。パーティション名が空の場合は、デフォルトのパーティションを使用します。

- `SetPartitionName(const std::string& partition_name)`

    パーティション名を設定します。パーティション名が空の場合は、デフォルトのパーティションを使用します。

- `WithColumnsData(std::vector<FieldDataPtr>&& columns_data)`

    フルエントインターフェースを使用してフィールドデータを設定します。ColumnsData と RowsData は同時に設定できません。

- `SetColumnsData(std::vector<FieldDataPtr>&& columns_data)`

    フィールドデータを設定します。ColumnsData と RowsData は同時に設定できません。

- `AddColumnData(const FieldDataPtr& column_data)`

    フルエントインターフェースを使用してフィールドデータを設定します。ColumnsData と RowsData は同時に設定できません。

- `WithRowsData(EntityRows&& rows_data)`

    フルエントインターフェースを使用してエンティティ行を設定します。ColumnsData と RowsData は同時に設定できません。

- `SetRowsData(EntityRows&& rows_data)`

    エンティティ行を設定します。ColumnsData と RowsData は同時に設定できません。

- `AddRowData(EntityRow&& row_data)`

    フルエントインターフェースを使用してエンティティ行を追加します。ColumnsData と RowsData は同時に設定できません。

### 列ペイロード型\{#column-payload-types}

コレクションのスキーマでは、[DataType](./Collections-DataType) を使用して各フィールドの論理型を宣言します。`Insert()` および `Upsert()` の場合は、共通の `FieldDataPtr` ベースポインターを介して対応する列コンテナーを渡します。

<table>
   <tr>
     <th><p>スキーマ [DataType](./Collections-DataType)</p></th>
     <th><p>列ペイロード型</p></th>
     <th><p>C++ 表現</p></th>
     <th><p>注記</p></th>
   </tr>
   <tr>
     <td><p>BOOL</p></td>
     <td><p>BoolFieldData</p></td>
     <td><p>bool</p></td>
     <td><p>ブールスカラー値です。</p></td>
   </tr>
   <tr>
     <td><p>INT8, INT16, INT32, INT64</p></td>
     <td><p>一致する Int&ast;[FieldData](./Vector-FieldData)</p></td>
     <td><p>一致する固定幅整数</p></td>
     <td><p>スキーマ型に一致するコンテナーを選択してください。</p></td>
   </tr>
   <tr>
     <td><p>FLOAT, DOUBLE</p></td>
     <td><p>FloatFieldData, DoubleFieldData</p></td>
     <td><p>float, double</p></td>
     <td><p>浮動小数点スカラー値です。</p></td>
   </tr>
   <tr>
     <td><p>VARCHAR, JSON, GEOMETRY, TIMESTAMPTZ</p></td>
     <td><p>VarCharFieldData or JSONFieldData</p></td>
     <td><p>std::string or nlohmann::json</p></td>
     <td><p>Geometry と timestamptz は、文字列ペイロードのエイリアスを介して転送されます。</p></td>
   </tr>
   <tr>
     <td><p>FLOAT_VECTOR, FLOAT16_VECTOR, BFLOAT16_VECTOR, INT8_VECTOR</p></td>
     <td><p>一致する密ベクトル [FieldData](./Vector-FieldData) クラス</p></td>
     <td><p>std::ベクトル&lt;float&gt;, std::ベクトル&lt;uint16_t&gt;, or std::ベクトル&lt;int8_t&gt;</p></td>
     <td><p>ベクトルエンコーディングに一致するコンテナーを選択してください。</p></td>
   </tr>
   <tr>
     <td><p>SPARSE_FLOAT_VECTOR, BINARY_VECTOR</p></td>
     <td><p>SparseFloatVecFieldData, BinaryVecFieldData</p></td>
     <td><p>std::map\<uint32_t, float> or dedicated binary storage</p></td>
     <td><p>バイナリベクトルは専用のクラスを使用します。</p></td>
   </tr>
   <tr>
     <td><p>ARRAY, STRUCT</p></td>
     <td><p>Specialized Array&ast;[FieldData](./Vector-FieldData) or StructFieldData</p></td>
     <td><p>Element-specific container or array-style nlohmann::json storage</p></td>
     <td><p>配列は要素型を宣言します。構造体は、[DataType](./Collections-DataType)::STRUCT を指定した配列テンプレートを使用します。</p></td>
   </tr>
   <tr>
     <td><p>UNKNOWN</p></td>
     <td><p>None</p></td>
     <td><p>None</p></td>
     <td><p>挿入ペイロードはありません。</p></td>
   </tr>
</table>

具象コンテナー `XxxFieldData` のポインターエイリアス `XxxFieldDataPtr` は `std::shared_ptr<XxxFieldData>` です。DML リクエストでは、これらの値を `FieldDataPtr` を介して受け取ります。

- `SetSkipRLS(bool skip_rls)`

    このリクエストで行レベルセキュリティ（RLS）の適用をバイパスするかどうかを設定します。

- `WithSkipRLS(bool skip_rls)`

    このリクエストで行レベルセキュリティ（RLS）の適用をバイパスするかどうかを設定します。

- `SetRLSPrincipal(const std::string& principal)`

    このリクエストのアプリケーションレベルの行レベルセキュリティ（RLS）プリンシパルを設定します。

- `WithRLSPrincipal(const std::string& principal)`

    このリクエストのアプリケーションレベルの行レベルセキュリティ（RLS）プリンシパルを設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

### [FieldData](./Vector-FieldData)\{#fielddata}

フィールドペイロードでは、[FieldData](./Vector-FieldData)、その具象エイリアス、および `FieldDataPtr` を使用します。テンプレートメソッド、配列とバイナリの特殊化、サポートされるペイロード形式については、そのページを参照してください。

### DmlResults\{#dmlresults}

このクラスは、データ変更操作（挿入、アップサート、削除）の結果を保持します。`InsertResponse`、`UpsertResponse`、または `DeleteResponse` の `Results()` を介してアクセスします。

```cpp
const DmlResults& results = response.Results();
```

**メソッド:**

- `const IDArray& IdArray() const`

    挿入、アップサート、または削除されたエンティティの ID です。自動 ID コレクションの場合は、挿入後にサーバーがこの値を設定します。整数 ID または文字列 ID の読み取り方法については、IDArray を参照してください。

- `uint64_t Timestamp() const`

    サーバー側の操作タイムスタンプです。後続の検索またはクエリ呼び出しで `guarantee_timestamp` として渡すことで、read-your-writes 整合性を確保できます。

- `uint64_t InsertCount() const`

    挿入された行数です。`InsertResponse` および `UpsertResponse` で値が設定されます。

- `uint64_t DeleteCount() const`

    削除された行数です。`DeleteResponse` および `UpsertResponse` で値が設定されます。

- `uint64_t UpsertCount() const`

    アップサートされた行数（新規挿入または既存データの置換）です。`UpsertResponse` で値が設定されます。

- `int64_t Cost() const`

    サーバーから報告された操作コストを VCU 単位で返します。利用できない場合は -1 を返します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外をスローしません。失敗の詳細については、`status.IsOk()` および `status.Message()` を確認してください。

## 例\{#example}

C++ SDK で Insert() を使用する例を示します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::InsertRequest();
milvus::InsertResponse response;
util::CheckStatus(client->Insert(request, response));
```
