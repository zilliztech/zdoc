---
title: "QueryIterator() | C++"
slug: /cpp/cpp/Vector-QueryIterator
sidebar_label: "QueryIterator()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "フィルター式に基づいて、スカラーフィールドから QueryIterator オブジェクトを取得します。イテレーターの使用中は MilvusClientV2 を切断しないでください。プライマリキーフィールド名をリクエストに割り当てます。 | C++"
type: docx
token: T4HRdSHCboHtR4xmvxqcekTvnX7
sidebar_position: 6
keywords: 
  - DiskANN
  - スパースベクトル
  - ベクトル次元
  - ANN 検索
  - zilliz
  - zilliz cloud
  - クラウド
  - QueryIterator()
  - cppv30
displayed_sidebar: cppSidebar

---

# QueryIterator()

フィルター式に基づいて、スカラーフィールドから QueryIterator オブジェクトを取得します。イテレーターの使用中は MilvusClientV2 を切断しないでください。プライマリキーフィールド名をリクエストに割り当てます。

```cpp
Status QueryIterator(QueryIteratorRequest& request, QueryIteratorPtr& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = QueryIteratorRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionNames(partition_names)
    .AddPartitionName(partition_name)
    .WithOutputFields(output_field_names)
    .AddOutputField(output_field)
    .WithConsistencyLevel(consistency_level)
    .WithFilter(filter)
    .AddFilterTemplate(key, filter_template)
    .WithFilterTemplates(filter_templates)
    .WithLimit(limit)
    .WithOffset(offset)
    .WithIgnoreGrowing(ignore_growing)
    .AddExtraParam(key, value)
    .WithTimezone(timezone)
    .WithOrderByFields(order_by_fields)
    .AddOrderByField(order_by_field)
    .WithReduceStopForBest(reduce_stop_for_best)
    .WithGroupByFields(group_by_fields)
    .WithCursor(cursor);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトデータベースを使用します。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトデータベースを使用します。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithPartitionNames(std::set<std::string>&& partition_names)`

    パーティション名を設定します。パーティション名が空の場合、コレクション全体をクエリします。

- `SetPartitionNames(std::set<std::string>&& partition_names)`

    パーティション名を設定します。パーティション名が空の場合、コレクション全体をクエリします。

- `AddPartitionName(const std::string& partition_name)`

    パーティション名を追加します。

- `WithOutputFields(std::set<std::string>&& output_field_names)`

    出力フィールド名を設定します。

- `SetOutputFields(std::set<std::string>&& output_field_names)`

    出力フィールド名を設定します。

- `AddOutputField(const std::string& output_field)`

    出力フィールドを追加します。

- `WithConsistencyLevel(ConsistencyLevel consistency_level)`

    整合性レベルを設定します。[Consistency Level](https://milvus.io/docs/consistency.md#Consistency-Level)。

- `SetConsistencyLevel(::milvus::ConsistencyLevel consistency_level)`

    整合性レベルを設定します。

- `WithFilter(std::string filter)`

    フィルター式を設定します。

- `SetFilter(std::string filter)`

    フィルター式を設定します。

- `AddFilterTemplate(std::string key, const nlohmann::json& filter_template)`

    フィルター式内のプレースホルダーに 1 つの値を追加します。これは、リクエストに空でないフィルターがある場合にのみ使用され、大きなリテラル値の繰り返し解析を回避します。

- `WithFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    フィルター式で使用されるすべてのプレースホルダー値を置き換えます。キーは \{age\} や \{city\} などのプレースホルダーに対応し、値には boolean 値、数値、文字列、または配列データを指定できます。

- `SetFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    フィルターテンプレートを設定します。詳細については、https://milvus.io/docs/filtering-templating.md#Filter-Templating を参照してください。

- `WithLimit(int64_t limit)`

    limit 値を設定します。式が空の場合にのみ使用できます。注記：この値は ExtraParams に保存されます。

- `SetLimit(int64_t limit)`

    limit 値を設定します。式が空の場合にのみ使用できます。注記：この値は ExtraParams に保存されます。

- `WithOffset(int64_t offset)`

    オフセット値を設定します。式が空の場合にのみ使用できます。注記：この値は ExtraParams に保存されます。

- `SetOffset(int64_t offset)`

    オフセット値を設定します。式が空の場合にのみ使用できます。注記：この値は ExtraParams に保存されます。

- `WithIgnoreGrowing(bool ignore_growing)`

    growing セグメントを無視するように設定します。注記：この値は ExtraParams に保存されます。

- `SetIgnoreGrowing(bool ignore_growing)`

    growing セグメントを無視するように設定します。注記：この値は ExtraParams に保存されます。

- `AddExtraParam(const std::string& key, const std::string& value)`

    追加のパラメーターを追加します。

- `WithTimezone(const std::string& timezone)`

    タイムゾーンを設定します。Timestamptz フィールドに適用されます。注記：この値は ExtraParams に保存されます。

- `SetTimezone(const std::string& timezone)`

    タイムゾーンを設定します。Timestamptz フィールドに適用されます。注記：この値は ExtraParams に保存されます。

- `WithOrderByFields(std::vector<OrderByField>&& order_by_fields)`

    クエリ結果の並べ替えに使用するフィールドを設定します。

- `SetOrderByFields(std::vector<OrderByField>&& order_by_fields)`

    クエリ結果の並べ替えに使用するフィールドを設定します。

- `AddOrderByField(OrderByField order_by_field)`

    クエリ結果の並べ替えに使用するフィールドを追加します。

- `WithReduceStopForBest(bool reduce_stop_for_best)`

    内部取得戦略のフラグを設定します。

- `SetReduceStopForBest(bool reduce_stop_for_best)`

    内部取得戦略のフラグを設定します。

- `SetSkipRLS(bool skip_rls)`

    このリクエストで行レベルセキュリティ（RLS）の適用をバイパスするかどうかを設定します。

- `WithSkipRLS(bool skip_rls)`

    このリクエストで行レベルセキュリティ（RLS）の適用をバイパスするかどうかを設定します。

- `SetRLSPrincipal(const std::string& principal)`

    このリクエストのアプリケーションレベルの行レベルセキュリティ（RLS）プリンシパルを設定します。

- `WithRLSPrincipal(const std::string& principal)`

    このリクエストのアプリケーションレベルの行レベルセキュリティ（RLS）プリンシパルを設定します。

- `SetGroupByFields(std::vector<std::string>&& group_by_fields)`

    クエリ結果をグループ化するために使用するフィールドを設定します。

- `WithGroupByFields(std::vector<std::string>&& group_by_fields)`

    クエリ結果をグループ化するために使用するフィールドを設定します。

- `SetExternalFilterFunc(const std::function<Status(SingleResult&)>& func)`

    返されるヒットの各ページに適用されるクライアント側のページフィルターを設定します。このコールバックをサポートするのは `SearchIterator` のみです。クエリイテレーターでは何も行われません。

- `SetPkSchema(const FieldSchema& schema)`

    イテレーターのページング値を正しくエスケープするために使用するプライマリキースキーマを設定します。

- `SetCollectionID(int64_t id)`

    サーバー側のキャッシュ動作で必要な場合に、イテレーターのページング用のコレクション ID を明示的に設定します。

- `SetBatchSize(int64_t batch_size)`

    各イテレーターページで要求するレコード数を設定します。

- `Cursor() (*const QueryIteratorCursor*)`

    ページネーションをその位置から再開するために、以前にキャプチャしたカーソルを取得します。設定されていない場合は `nullptr` を返します。

- `SetCursor(const QueryIteratorCursor& cursor)`

    ページネーションをその位置から再開するために、以前にキャプチャしたカーソルを設定します。

- `WithCursor(const QueryIteratorCursor& cursor)`

    ページネーションをその位置から再開するために、以前にキャプチャしたカーソルを設定します。再開時にはリクエストの `Offset` は無視されます。カーソルはすでに消費済みの行より後を指しているためです。要素フィルターイテレーターを再開するには、同じ `element_filter(...)` 式を再度指定する必要があります。そうしないと、カーソルの要素オフセットは暗黙的に破棄されます。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

### [FieldData](./Vector-FieldData)\{#fielddata}

フィールドのペイロードには [FieldData](./Vector-FieldData)、その具象エイリアス、および `FieldDataPtr` が使用されます。テンプレートメソッド、配列およびバイナリの特殊化、サポートされているペイロード形式については、そのページを参照してください。

### QueryResults\{#queryresults}

このクラスは、`Query()` 呼び出しによって返される列ベースの結果データを保持します。`QueryResponse` オブジェクトの `Results()` を介してアクセスします。

```cpp
const QueryResults& results = response.Results();
```

**メソッド：**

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

    返された行数。クエリで `count(*)` を使用すると、集計された件数が返されます。

- `const std::vector<std::vector<int64_t>>& ElementIndices() const`

    行ごとの要素インデックスです。各内側リストには、`element_filter` クエリに一致したエンティティ内の要素オフセットが格納されます。通常のクエリでは空のままです。クエリイテレーターは代わりに各エンティティを一致した要素ごとに 1 行へ展開し、`offset` 列を追加するため、返されるページには要素インデックスが含まれません。

### 出力フィールドの型\{#output-field-types}

要求されたエンティティフィールドは、`FieldDataPtr` を介して返されます。具象型 `XxxFieldData` は、フィールドのスキーマ [DataType](./Collections-DataType) に従います。ベースポインターには `OutputField(name)` を使用し、チェック済みの共有ポインターキャストには `OutputField<T>(name)` を使用します。

ポインターの規則は XxxFieldDataPtr = std::shared_ptr&lt;XxxFieldData&gt; です。この結果表現はクエリインターフェースで使用され、ポインターエイリアスが個別の API ページになるわけではありません。

### Iterator\{#iterator}

抽象基底クラスです。直接インスタンス化しないでください。以下の QueryIterator エイリアスを使用してください。

```cpp
template <typename T>
class Iterator {
 public:
    virtual Status Next(T& results) = 0;
    virtual Status Cursor(QueryIteratorCursor& cursor) const;
};
```

- `virtual Status Next(T& results) = 0`

- `virtual Status Cursor(QueryIteratorCursor& cursor) const`

    現在の位置を再開可能なカーソルとしてキャプチャします。これをサポートするのは QueryIterator のみです。SearchIterator は `StatusCode::NOT_SUPPORTED` を返します。

### QueryIterator\{#queryiterator}

`QueryIterator()` 呼び出しからの `QueryResults` バッチを反復処理します。`Next()` を呼び出すたびに、次の行バッチで `QueryResults` が埋められます。

```cpp
using QueryIterator    = Iterator<QueryResults>;
using QueryIteratorPtr = std::shared_ptr<QueryIterator>;
```

`MilvusClientV2::QueryIterator(QueryIteratorRequest&, QueryIteratorPtr&)` を介して取得します。

### QueryIteratorCursor\{#queryiteratorcursor}

ページネーションを再開するために使用する、`QueryIterator` の位置のシリアライズ可能なスナップショットです。元のイテレーターのセッションタイムスタンプ、最後に返されたプライマリキー、および（要素フィルターイテレーターの場合は）最後に一致した要素オフセットをキャプチャします。この位置から正確に再開するには、リクエストの `WithCursor()` を介してそれを渡し直します。要素フィルターイテレーターを再開するには、同じ `element_filter(...)` 式を再度指定する必要があります。そうしないと、カーソルの要素オフセットは暗黙的に破棄されます。

```cpp
QueryIteratorCursor();
```

- `uint64_t SessionTs() const` / `Status SetSessionTs(uint64_t session_ts)` / `WithSessionTs(uint64_t session_ts)`

    元のイテレーターから固定された MVCC セッションタイムスタンプを取得または設定します。

- `bool HasIntPk() const`

    Int64 プライマリキーの位置が存在するかどうかを示します。

- `int64_t IntPk() const` / `Status SetIntPk(int64_t pk)` / `WithIntPk(int64_t pk)`

    Int64 プライマリキーの位置を取得または設定します。

- `bool HasStrPk() const`

    VarChar プライマリキーの位置が存在するかどうかを示します。

- `const std::string& StrPk() const` / `Status SetStrPk(const std::string& pk)` / `WithStrPk(const std::string& pk)`

    VarChar プライマリキーの位置を取得または設定します。

- `bool HasLastElementOffset() const`

    最後のプライマリキー内の要素位置が存在するかどうかを示します。

- `int64_t LastElementOffset() const` / `Status SetLastElementOffset(int64_t offset)` / `WithLastElementOffset(int64_t offset)`

    最後のプライマリキー内の要素位置を取得または設定します。これは要素フィルターイテレーターでのみ意味を持ちます。通常のイテレーターでは未設定のままです。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

C++ SDK で QueryIterator() を使用する例を示します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::QueryIteratorRequest();
milvus::QueryIteratorPtr response;
util::CheckStatus(client->QueryIterator(request, response));
```
