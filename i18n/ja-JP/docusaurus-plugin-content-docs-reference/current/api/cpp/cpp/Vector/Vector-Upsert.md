---
title: "Upsert() | C++"
slug: /cpp/cpp/Vector-Upsert
sidebar_label: "Upsert()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "コレクションのエンティティを upsert します。列ベースのデータまたは行ベースのデータを入力できます。 | C++"
type: docx
token: ZOzKddUzaoED8mxB0znc6njxngR
sidebar_position: 10
keywords: 
  - Annoy ベクトル検索
  - milvus
  - Zilliz
  - milvus ベクトルデータベース
  - zilliz
  - Zilliz Cloud
  - クラウド
  - Upsert()
  - cppv30
displayed_sidebar: cppSidebar

---

# Upsert()

コレクションのエンティティを upsert します。列ベースのデータまたは行ベースのデータを入力できます。

```cpp
Status Upsert(const UpsertRequest& request, UpsertResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = UpsertRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionName(partition_name)
    .WithColumnsData(columns_data)
    .AddColumnData(column_data)
    .WithRowsData(rows_data)
    .AddRowData(row_data)
    .WithPartialUpdate(partial_update)
    .WithFieldOps(field_ops)
    .AddFieldOp(field_op);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    データベース名を設定します。データベース名が空の場合、デフォルトデータベースのコレクションが一覧表示されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトデータベースを使用します。

- `WithCollectionName(const std::string& collection_name)`

    コレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクションの名前を設定します。

- `WithPartitionName(const std::string& partition_name)`

    パーティションの新しい名前を設定します。パーティション名が空の場合、デフォルトパーティションにデータが挿入されます。

- `SetPartitionName(const std::string& partition_name)`

    パーティション名を設定します。パーティション名が空の場合、デフォルトパーティションが使用されます。

- `WithColumnsData(std::vector<FieldDataPtr>&& columns_data)`

    fluent インターフェースを使用してフィールドデータを設定します。ColumnsData と RowsData の両方は設定できません。

- `SetColumnsData(std::vector<FieldDataPtr>&& columns_data)`

    フィールドデータを設定します。ColumnsData と RowsData の両方は設定できません。

- `AddColumnData(const FieldDataPtr& column_data)`

    fluent インターフェースを使用してフィールドデータを設定します。ColumnsData と RowsData の両方は設定できません。

- `WithRowsData(EntityRows&& rows_data)`

    fluent インターフェースを使用してエンティティ行を設定します。ColumnsData と RowsData の両方は設定できません。

- `SetRowsData(EntityRows&& rows_data)`

    エンティティ行を設定します。ColumnsData と RowsData の両方は設定できません。

- `AddRowData(EntityRow&& row_data)`

    fluent インターフェースを使用してエンティティ行を追加します。ColumnsData と RowsData の両方は設定できません。

- `WithPartialUpdate(bool partial_update)`

    部分更新を設定します。True の場合、指定したフィールドのみが更新され、その他のフィールドは変更されません。デフォルトは False です。

- `SetPartialUpdate(bool partial_update)`

    部分更新を設定します。True の場合、指定したフィールドのみが更新され、その他のフィールドは変更されません。デフォルトは False です。

- `WithFieldOps(std::vector<FieldPartialUpdateOp>&& field_ops)`

    フィールドごとの部分更新操作（REPLACE、ARRAY_APPEND、ARRAY_REMOVE、PATH_REPLACE）を設定します。ARRAY_APPEND および ARRAY_REMOVE は、部分更新セマンティクスを自動的に有効にします。オプションです。

- `SetFieldOps(std::vector<FieldPartialUpdateOp>&& field_ops)`

    フィールドごとの部分更新操作を設定します。ARRAY_APPEND および ARRAY_REMOVE は、部分更新セマンティクスを自動的に有効にします。

- `AddFieldOp(FieldPartialUpdateOp field_op)`

    フィールドごとの部分更新操作を追加します。

### FieldPartialUpdateOp\{#fieldpartialupdateop}

部分 upsert 中にフィールド値がどのように適用されるかを説明します。`FieldName()` で指定されたフィールドは、upsert ペイロードにも含まれている必要があります。

```cpp
FieldPartialUpdateOp();
explicit FieldPartialUpdateOp(std::string field_name, OpType op_type = OpType::REPLACE);
```

**パラメーター：**

- **field_name** (*std::string*)

    更新対象のフィールドの名前です。

- **op_type** (*OpType*)

    部分更新操作の種類です。デフォルト：`OpType::REPLACE`。

**メソッド：**

- `const std::string& FieldName() const` / `WithFieldName(std::string field_name)` / `SetFieldName(std::string field_name)`

    更新対象のフィールド名を取得または設定します。

- `OpType GetOpType() const` / `WithOpType(OpType op_type)` / `SetOpType(OpType op_type)`

    部分更新操作の種類を取得または設定します。

- `const std::string& Path() const` / `WithPath(std::string path)` / `SetPath(std::string path)`

    PATH_REPLACE 操作のパスを取得または設定します。

`OpType` 列挙型は、部分 upsert 中に対象フィールドへ適用される操作を定義します：

```cpp
enum class OpType {
    REPLACE,
    ARRAY_APPEND,
    ARRAY_REMOVE,
    PATH_REPLACE,
};
```

**定数：**

- **REPLACE**

    既存のフィールド値を上書きします。すべてのフィールド型でサポートされます。フィールドを対象とする操作が指定されていない場合、これがデフォルトになります。

- **ARRAY_APPEND**

    指定された要素を既存の配列フィールドに追加します。配列フィールドでのみサポートされます。結果の配列長は、フィールドの `max_capacity` を超えてはなりません。

- **ARRAY_REMOVE**

    指定された各要素のすべての出現を既存の配列フィールドから削除します。配列フィールドでのみサポートされます。既存の配列が空の場合、または一致する指定要素がない場合は、効果はありません。

- **PATH_REPLACE**

    親フィールドを基準とするパスで選択された既存の値を置き換えます。構造体フィールドでサポートされます。`[index]` を使用して完全な要素を 1 つ置き換えるか、`[index][child]` を使用して構造体の子を 1 つ置き換えます。各オペランド行には構造体要素が 1 つ含まれます。子パスは選択された子のみを送信し、各オペランドにはそのキーを明示的に含める必要があります。

### 列ペイロード型\{#column-payload-types}

コレクションのスキーマでは、[DataType](./Collections-DataType) を使用して各フィールドの論理型を宣言します。`Insert()` および `Upsert()` では、共通の `FieldDataPtr` ベースポインターを介して対応する列コンテナを指定します。

<table>
   <tr>
     <th><p>スキーマの [DataType](./Collections-DataType)</p></th>
     <th><p>列ペイロード型</p></th>
     <th><p>C++ 表現</p></th>
     <th><p>注記</p></th>
   </tr>
   <tr>
     <td><p>BOOL</p></td>
     <td><p>BoolFieldData</p></td>
     <td><p>bool</p></td>
     <td><p>ブール型のスカラー値です。</p></td>
   </tr>
   <tr>
     <td><p>INT8, INT16, INT32, INT64</p></td>
     <td><p>対応する Int&ast;[FieldData](./Vector-FieldData)</p></td>
     <td><p>対応する固定幅整数</p></td>
     <td><p>スキーマ型に対応するコンテナを選択します。</p></td>
   </tr>
   <tr>
     <td><p>FLOAT, DOUBLE</p></td>
     <td><p>FloatFieldData, DoubleFieldData</p></td>
     <td><p>float, double</p></td>
     <td><p>浮動小数点のスカラー値です。</p></td>
   </tr>
   <tr>
     <td><p>VARCHAR, JSON, GEOMETRY, TIMESTAMPTZ</p></td>
     <td><p>VarCharFieldData または JSONFieldData</p></td>
     <td><p>std::string または nlohmann::json</p></td>
     <td><p>Geometry および timestamptz は、文字列ペイロードのエイリアスを介して転送されます。</p></td>
   </tr>
   <tr>
     <td><p>FLOAT_VECTOR, FLOAT16_VECTOR, BFLOAT16_VECTOR, INT8_VECTOR</p></td>
     <td><p>対応する密ベクトル [FieldData](./Vector-FieldData) クラス</p></td>
     <td><p>std::ベクトル&lt;float&gt;、std::ベクトル&lt;uint16_t&gt;、または std::ベクトル&lt;int8_t&gt;</p></td>
     <td><p>ベクトルエンコーディングに対応するコンテナを選択します。</p></td>
   </tr>
   <tr>
     <td><p>SPARSE_FLOAT_VECTOR, BINARY_VECTOR</p></td>
     <td><p>SparseFloatVecFieldData, BinaryVecFieldData</p></td>
     <td><p>std::map\<uint32_t, float> または専用のバイナリストレージ</p></td>
     <td><p>バイナリベクトルでは専用のクラスを使用します。</p></td>
   </tr>
   <tr>
     <td><p>ARRAY, STRUCT</p></td>
     <td><p>特殊化された Array&ast;[FieldData](./Vector-FieldData) または StructFieldData</p></td>
     <td><p>要素固有のコンテナまたは配列形式の nlohmann::json ストレージ</p></td>
     <td><p>配列は要素型を宣言します。構造体は [DataType](./Collections-DataType)::STRUCT を指定した配列テンプレートを使用します。</p></td>
   </tr>
   <tr>
     <td><p>UNKNOWN</p></td>
     <td><p>なし</p></td>
     <td><p>なし</p></td>
     <td><p>挿入ペイロードがありません。</p></td>
   </tr>
</table>

具象コンテナ `XxxFieldData` の場合、ポインターエイリアス `XxxFieldDataPtr` は `std::shared_ptr<XxxFieldData>` です。DML リクエストは、これらの値を `FieldDataPtr` を介して受け取ります。

- `SetSkipRLS(bool skip_rls)`

    このリクエストで行レベルセキュリティの適用をバイパスするかどうかを設定します。

- `WithSkipRLS(bool skip_rls)`

    このリクエストで行レベルセキュリティの適用をバイパスするかどうかを設定します。

- `SetRLSPrincipal(const std::string& principal)`

    このリクエストに対するアプリケーションレベルの行レベルセキュリティプリンシパルを設定します。

- `WithRLSPrincipal(const std::string& principal)`

    このリクエストに対するアプリケーションレベルの行レベルセキュリティプリンシパルを設定します。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

### [FieldData](./Vector-FieldData)\{#fielddata}

フィールドペイロードでは、[FieldData](./Vector-FieldData)、その具象エイリアス、および `FieldDataPtr` を使用します。テンプレートメソッド、配列およびバイナリの特殊化、サポートされるペイロード形式については、そのページを参照してください。

### DmlResults\{#dmlresults}

このクラスは、データ変更操作（挿入、upsert、または削除）の結果を保持します。`InsertResponse`、`UpsertResponse`、または `DeleteResponse` の `Results()` を介してアクセスします。

```cpp
const DmlResults& results = response.Results();
```

**メソッド：**

- `const IDArray& IdArray() const`

    挿入、upsert、または削除されたエンティティの ID です。自動 ID のコレクションでは、挿入後にサーバーがこの値を設定します。整数または文字列の ID を読み取る方法については、IDArray を参照してください。

- `uint64_t Timestamp() const`

    サーバー側の操作タイムスタンプです。後続の検索またはクエリ呼び出しで `guarantee_timestamp` として渡すことで、read-your-writes 整合性を確保できます。

- `uint64_t InsertCount() const`

    挿入された行の数です。`InsertResponse` および `UpsertResponse` に設定されます。

- `uint64_t DeleteCount() const`

    削除された行の数です。`DeleteResponse` および `UpsertResponse` に設定されます。

- `uint64_t UpsertCount() const`

    upsert された（新規として挿入されたか、既存の行が置き換えられた）行の数です。`UpsertResponse` に設定されます。

- `int64_t Cost() const`

    サーバーから報告された VCU 単位の操作コストを返します。利用できない場合は -1 を返します。

**エラーハンドリング：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を介して報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` および `status.Message()` を確認してください。

## 例\{#example}

C++ SDK で Upsert() を使用する例を示します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::UpsertRequest();
milvus::UpsertResponse response;
util::CheckStatus(client->Upsert(request, response));
```
