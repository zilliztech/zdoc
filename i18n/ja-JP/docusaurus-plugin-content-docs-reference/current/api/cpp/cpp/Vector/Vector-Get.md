---
title: "Get() | C++"
slug: /cpp/cpp/Vector-Get
sidebar_label: "Get()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、主キーを指定してクエリを発行し、レコードのリストを返します。 | C++"
type: docx
token: Ve9xdWGNYobA52xfC7kcD4wMnkh
sidebar_position: 2
keywords: 
  - ビデオ検索
  - AI ハルシネーション
  - AI エージェント
  - セマンティック検索
  - zilliz
  - zilliz cloud
  - cloud
  - Get()
  - cppv30
displayed_sidebar: cppSidebar

---

# Get()

主キーを指定してクエリを実行し、レコードのリストを返します。

```cpp
Status Get(const GetRequest& request, GetResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = GetRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionNames(partition_names)
    .WithOutputFields(output_field_names)
    .WithConsistencyLevel(consistency_level)
    .WithIDs(id_array)
    .AddExtraParam(key, value);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが使用されます。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithPartitionNames(std::set<std::string>&& partition_names)`

    パーティションの名前を設定します。パーティション名が空の場合は、コレクション全体がクエリされます。

- `SetPartitionNames(std::set<std::string>&& partition_names)`

    パーティション名を設定します。パーティション名が空の場合は、コレクション全体がクエリされます。

- `AddPartitionName(const std::string& partition_name)`

    パーティション名を追加します。

- `WithOutputFields(std::set<std::string>&& output_field_names)`

    出力フィールド名を設定します。

- `SetOutputFields(std::set<std::string>&& output_field_names)`

    出力フィールド名を設定します。

- `AddOutputField(const std::string& output_field)`

    出力フィールドを追加します。

- `WithConsistencyLevel(ConsistencyLevel consistency_level)`

    整合性レベルを設定します。

- `SetConsistencyLevel(::milvus::ConsistencyLevel consistency_level)`

    整合性レベルを設定します。

- `WithIDs(std::vector<int64_t>&& id_array)`

    整数の ID 配列を設定します。

- `SetIDs(std::vector<int64_t>&& id_array)`

    ID 配列を設定します。注：このメソッドは ID 配列をリセットします。

- `WithIDs(std::vector<std::string>&& id_array)`

    文字列の ID 配列を設定します。

- `SetIDs(std::vector<std::string>&& id_array)`

    ID 配列を設定します。注：このメソッドは ID 配列をリセットします。

- `SetSkipRLS(bool skip_rls)`

    このリクエストで行レベルセキュリティ（RLS）の適用をバイパスするかどうかを設定します。

- `WithSkipRLS(bool skip_rls)`

    このリクエストで行レベルセキュリティ（RLS）の適用をバイパスするかどうかを設定します。

- `SetRLSPrincipal(const std::string& principal)`

    このリクエストのアプリケーションレベルの行レベルセキュリティ（RLS）プリンシパルを設定します。

- `WithRLSPrincipal(const std::string& principal)`

    このリクエストのアプリケーションレベルの行レベルセキュリティ（RLS）プリンシパルを設定します。

- `AddExtraParam(const std::string& key, const std::string& value)`

    基になるクエリに対して有効な追加パラメーター（たとえば `"time_fields"`）を追加します。

**戻り値:**

*[Status](./Client-Status)* と *GetResponse*

`status.IsOk()` を確認して、成功したかどうかを判定します。

### [FieldData](./Vector-FieldData)\{#fielddata}

フィールドペイロードでは、[FieldData](./Vector-FieldData)、その具象エイリアス、および `FieldDataPtr` を使用します。テンプレートメソッド、配列とバイナリの特殊化、サポートされるペイロード形式については、そのページを参照してください。

### QueryResults\{#queryresults}

このクラスは、`Query()` 呼び出しから返される列ベースの結果データを保持します。`QueryResponse` オブジェクトの `Results()` を介してアクセスします。

```cpp
const QueryResults& results = response.Results();
```

**メソッド:**

- `FieldDataPtr OutputField(const std::string& name) const`

    指定した名前の出力フィールドを `FieldDataPtr` として返します。`std::dynamic_pointer_cast<Int64FieldData>(results.OutputField("id"))` を使用して具象型にキャストします。

- `const std::vector<FieldDataPtr>& OutputFields() const`

    サーバーから返された順序ですべての出力フィールドを返します。

- `const std::set<std::string>& OutputFieldNames() const`

    クエリで要求された出力フィールド名のセットを返します。

- `Status OutputRows(EntityRows& rows) const`

    すべての結果行を JSON 形式の行マップのベクトルに変換し、`rows` に格納します。

- `Status OutputRow(int i, EntityRow& row) const`

    インデックス `i` の行を JSON 形式の行マップに変換します。

- `uint64_t GetRowCount() const`

    返された行数です。クエリで `count(*)` が使用されている場合、集計された件数を返します。

- `const std::vector<std::vector<int64_t>>& ElementIndices() const`

    行ごとの要素インデックスです。各内側リストには、`element_filter` クエリに一致したエンティティ内の要素オフセットが格納されます。通常のクエリでは、これは空のままです。これに対し、クエリイテレーターは、一致した要素ごとにエンティティを 1 行に展開し、`offset` 列を追加します。そのため、配信されるページには要素インデックスが含まれません。

- `void Clear()`

    結果データをクリアします。

#### GetResponse statistics\{#getresponse-statistics}

`GetResponse` オブジェクトは、操作のコストを表す実行統計情報を公開します。

**メソッド:**

- `int64_t Cost() const`

    操作の実行コストをコスト単位で返します。報告されていない場合は -1 を返します。

- `int64_t ScannedRemoteBytes() const`

    リモートストレージからスキャンされたバイト数を返します。

- `int64_t ScannedTotalBytes() const`

    スキャンされた合計バイト数を返します。

- `float CacheHitRatio() const`

    キャッシュヒット率を 0.0～1.0 の値として返します。

- `uint64_t SessionTs() const`

    整合性のある読み取りに使用されるセッションタイムスタンプを返します。

**エラーハンドリング：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

## フィールドデータの型エイリアス\{#field-data-type-aliases}

<table>
   <tr>
     <th><p>カテゴリ</p></th>
     <th><p>具象型</p></th>
     <th><p>表現と備考</p></th>
   </tr>
   <tr>
     <td><p>スカラー</p></td>
     <td><p>BoolFieldData, Int8FieldData, Int16FieldData, Int32FieldData, Int64FieldData, FloatFieldData, DoubleFieldData, VarCharFieldData, JSONFieldData, GeometryFieldData, TimestamptzFieldData</p></td>
     <td><p>[FieldData](./Vector-FieldData)\<T, [DataType](./Collections-DataType)::…> のエイリアスです。Geometry は WKT 文字列を使用し、timestamptz は ISO-8601 文字列を使用します。</p></td>
   </tr>
   <tr>
     <td><p>ベクトル</p></td>
     <td><p>FloatVecFieldData, Float16VecFieldData, BFloat16VecFieldData, Int8VecFieldData, SparseFloatVecFieldData, BinaryVecFieldData</p></td>
     <td><p>密ベクトルと疎ベクトルのコンテナです。BinaryVecFieldData は、文字列変換ヘルパーを備えた派生クラスです。</p></td>
   </tr>
   <tr>
     <td><p>配列と構造体</p></td>
     <td><p>ArrayBoolFieldData, ArrayInt8FieldData, ArrayInt16FieldData, ArrayInt32FieldData, ArrayInt64FieldData, ArrayFloatFieldData, ArrayDoubleFieldData, ArrayVarCharFieldData, StructFieldData</p></td>
     <td><p>ArrayFieldData&lt;T, Et&gt; のエイリアスです。各エンティティ行はベクトルです。Struct の値には JSON ストレージが使用されます。</p></td>
   </tr>
   <tr>
     <td><p>共有ポインター</p></td>
     <td><p>XxxFieldDataPtr</p></td>
     <td><p>各具象フィールドデータ型には、対応する std::shared_ptr&lt;XxxFieldData&gt; エイリアスがあります。</p></td>
   </tr>
</table>

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

std::vector<int64_t> ids = {5, 1, 10, 8};
auto request = milvus::GetRequest()
                   .WithCollectionName(collection_name)
                   .WithIDs(std::move(ids))
                   .AddOutputField(field_vector);

milvus::GetResponse response;
status = client->Get(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto query_results = response.Results();
milvus::EntityRows output_rows;
status = query_results.OutputRows(output_rows);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "Get results:" << std::endl;
for (const auto& row : output_rows) {
    std::cout << "\t" << row << std::endl;
}
```
