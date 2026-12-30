---
title: "StructArray の制限 | Cloud"
slug: /struct-array-limits
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "StructArray のサポートは、スキーマ定義、挿入ペイロード、インデックス作成、検索モード、StructArray 固有のフィルターに及びます。本番環境で StructArray の動作に依存する前に、このページを制限事項のリファレンスとして使用してください。 | Cloud"
type: origin
displayed_sidebar: default
token: shared-struct-array-limits
sidebar_label: "StructArray の制限"
sidebar_position: 5
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/schema/structarray-limits.md"

---

# StructArray の制限

StructArray のサポートは、スキーマ定義、挿入ペイロード、インデックス作成、検索モード、StructArray 固有のフィルターに及びます。本番環境で StructArray の動作に依存する前に、このページを制限事項のリファレンスとして使用してください。

StructArray の制限の大半は、StructArray スキーマモデル、ベクトルサブフィールドに選択する検索モード、コレクションが実行されている Zilliz Cloud バージョンのいずれか 3 つに起因します。

## 制限の概要\{#limits-at-a-glance}

主な StructArray の制限は次のとおりです。

| 項目 | 制限 |
| --- | --- |
| スキーマの形式 | Struct は、Array フィールドの要素型としてのみ使用できます。Struct はトップレベルのコレクションフィールドとしてサポートされていません。 |
| サブフィールドのスキーマ | 同じ StructArray フィールド内のすべての Struct 要素は、1 つの定義済み Struct スキーマを共有します。 |
| ネストされたサブフィールド | Struct には、1 レベルのネストを持つスカラー `ARRAY` サブフィールドを含めることができます。ネストされた `Struct`、`ArrayOfStruct`、JSON サブフィールドは、どのバージョンでもサポートされていません。 |
| 容量 | `max_capacity` は必須で、1 つのエンティティが StructArray フィールドに格納できる Struct 要素数を制限します。 |
| サブフィールドの変更 | 既存の StructArray フィールドに要素単位で NULL を許容するサブフィールドを追加したり、サブフィールドを削除したりできます。 |
| サブフィールドのパス | インデックス、検索対象、出力フィールド、フィルターには、`chunks[emb]` などの `structArray[subfield]` パスを使用します。`chunks.emb` は使用しないでください。 |
| 挿入時の形式 | StructArray フィールドはオブジェクトの配列として挿入します。挿入ペイロード内ではパス構文を使用しないでください。 |
| ベクトルインデックス | ベクトルフィールドまたはベクトルサブフィールドは、1 つのインデックスのみ受け入れます。EmbeddingList 検索と要素レベルの検索には、別々のベクトルサブフィールドを使用してください。 |
| 関数 | StructArray フィールド内のフィールドまたはサブフィールドでは、フィールド関数はサポートされていません。 |
| NULL を許容するフィールド | NULL を許容する StructArray フィールドは、バージョンによる制限があります。行レベルの NULL は StructArray フィールド全体に適用されます。サブフィールドでは、個々の Struct 要素で NULL 値を追加で許可できます。スカラーまたはベクトルサブフィールドでは `nullable=True`、配列サブフィールドでは `element_nullable=True` を指定します。Struct 要素自体を NULL にすることはできません。 |
| フィールドの動的追加 | 既存のコレクションへの StructArray フィールドの追加はバージョンによる制限があり、追加するフィールドは NULL を許容する必要があります。 |

## スキーマの制限\{#schema-limits}

StructArray スキーマには、次の制限があります。

<NextChannel action="exclude">

| 制限 | 詳細 |
| --- | --- |
| Struct はトップレベルのフィールド型ではありません。 | `datatype=DataType.ARRAY`、`element_type=DataType.STRUCT`、および `struct_schema` を指定して StructArray フィールドを作成します。 |
| すべての要素が 1 つのスキーマを共有します。 | StructArray フィールド内のすべての Struct 要素は、同じサブフィールドリストとサブフィールドのデータ型に従います。 |
| `max_capacity` は必須です。 | 1 つのエンティティ内の Struct 要素数は、StructArray フィールドに設定された `max_capacity` を超えてはなりません。 |
| スカラー `ARRAY` サブフィールドには、サブフィールドごとの `max_capacity` があります。 | スカラー `ARRAY` サブフィールドは内部配列の `max_capacity` を宣言し、Zilliz Cloud は、内部配列がそのサブフィールドで宣言された容量を超える Struct 要素を拒否します。値はサブフィールド間で一致する必要はありません。値は 0 より大きく、デフォルトが 4096 の `proxy.maxArrayCapacity` を超えてはなりません。 |
| サブフィールドは変更できます。 | 要素単位で NULL を許容するサブフィールドを追加するか、`chunks[lang]` などのパスでサブフィールドを削除します。StructArray フィールドの最後のサブフィールド、コレクションの最後のベクトルフィールド、または Function で使用されているサブフィールドは削除できません。 |
| ネストされた Struct はサポートされていません。 | Struct には、ネストされた `Struct`、`ArrayOfStruct`、JSON サブフィールドを含めることはできません。Struct には、1 レベルのネストを持つスカラー `ARRAY` サブフィールドを含めることができます。`ARRAY` サブフィールドにベクトルを格納することはできません。 |
| StructArray 内では関数はサポートされていません。 | StructArray フィールドまたはそのサブフィールドにフィールド関数を定義しないでください。 |
| StructArray フィールドのフィールドプロパティには制限があります。 | StructArray フィールドまたはサブフィールドパスに対する `alter_collection_field()` は、`mmap.enabled`、`field.description`、`warmup` のみを受け入れます。`max_capacity` や `max_length` などの他のプロパティは拒否されます。 |
| サブフィールドではテキスト分析はサポートされていません。 | Struct サブフィールドに `enable_match` または `enable_analyzer` を設定すると拒否されます。テキストインデックスはトップレベルのフィールドにのみ構築されます。 |

</NextChannel>

<NextChannel action="include">

| 制限 | 詳細 |
| --- | --- |
| Struct はトップレベルのフィールド型ではありません。 | `datatype=DataType.ARRAY`、`element_type=DataType.STRUCT`、および `struct_schema` を指定して StructArray フィールドを作成します。 |
| すべての要素が 1 つのスキーマを共有します。 | StructArray フィールド内のすべての Struct 要素は、同じサブフィールドリストとサブフィールドのデータ型に従います。 |
| `max_capacity` は必須です。 | 1 つのエンティティ内の Struct 要素数は、StructArray フィールドに設定された `max_capacity` を超えてはなりません。 |
| スカラー `ARRAY` サブフィールドには、サブフィールドごとの `max_capacity` があります。 | スカラー `ARRAY` サブフィールドは内部配列の `max_capacity` を宣言し、Zilliz Cloud は、内部配列がそのサブフィールドで宣言された容量を超える Struct 要素を拒否します。値はサブフィールド間で一致する必要はありません。値は 0 より大きく、デフォルトが 4096 の `proxy.maxArrayCapacity` を超えてはなりません。 |
| サブフィールドは変更できます。 | 要素単位で NULL を許容するサブフィールドを追加するか、`chunks[lang]` などのパスでサブフィールドを削除します。StructArray フィールドの最後のサブフィールド、コレクションの最後のベクトルフィールド、または Function で使用されているサブフィールドは削除できません。 |
| ネストされた Struct はサポートされていません。 | Struct には、ネストされた `Struct`、`ArrayOfStruct`、JSON サブフィールドを含めることはできません。Struct には、1 レベルのネストを持つスカラー `ARRAY` サブフィールドを含めることができます。`ARRAY` サブフィールドにベクトルを格納することはできません。 |
| StructArray 内では関数はサポートされていません。 | StructArray フィールドまたはそのサブフィールドにフィールド関数を定義しないでください。 |
| StructArray フィールドのフィールドプロパティには制限があります。 | StructArray フィールドまたはサブフィールドパスに対する `alter_collection_field()` は、`mmap.enabled`、`field.description`、`warmup` のみを受け入れます。`max_capacity` や `max_length` などの他のプロパティは拒否されます。 |
| テキストマッチは、スカラー `VARCHAR` サブフィールドでのみ使用できます。 | Milvus v3.0.x と互換性のあるクラスターでは、`enable_analyzer=True` と `enable_match=True` の両方を設定したスカラー `VARCHAR` サブフィールドで `TEXT_MATCH`、`PHRASE_MATCH`、`TEXT_MATCH_FUZZY` がサポートされています。テキストインデックスは Zilliz Cloud によって自動的に構築されます。 |

</NextChannel>

スキーマ作成の例については、[Create a StructArray Field](./create-struct-array) を参照してください。

## サポートされるサブフィールドのデータ型\{#supported-subfield-data-types}

StructArray のサブフィールドは、物理的な配列形式のストレージにマッピングされます。次の表は、サポートされる物理型とサポートされない物理型を示します。

| Struct サブフィールドの物理型 | サポート | 注記 |
| --- | --- | --- |
| Array&lt;Bool&gt; | サポート対象 | サブフィールドを `DataType.BOOL` として定義します。 |
| Array&lt;Int8/Int16/Int32/Int64&gt; | サポート対象 | サブフィールドを `DataType.INT8`、`DataType.INT16`、`DataType.INT32`、または `DataType.INT64` として定義します。 |
| Array&lt;Float/Double&gt; | サポート対象 | サブフィールドを `DataType.FLOAT` または `DataType.DOUBLE` として定義します。 |
| Array&lt;VarChar&gt; | サポート対象 | サブフィールドを `DataType.VARCHAR` として定義し、`max_length` を設定します。 |
| ArrayOfVector&lt;FloatVector&gt; | サポート対象 | サブフィールドを `DataType.FLOAT_VECTOR` として定義し、`dim` を設定します。 |
| ArrayOfVector&lt;Float16Vector&gt; | サポート対象 | サブフィールドを `DataType.FLOAT16_VECTOR` として定義し、`dim` を設定します。 |
| ArrayOfVector&lt;BFloat16Vector&gt; | サポート対象 | サブフィールドを `DataType.BFLOAT16_VECTOR` として定義し、`dim` を設定します。 |
| ArrayOfVector&lt;Int8Vector&gt; | サポート対象 | サブフィールドを `DataType.INT8_VECTOR` として定義し、`dim` を設定します。 |
| ArrayOfVector&lt;BinaryVector&gt; | サポート対象 | サブフィールドを `DataType.BINARY_VECTOR` として定義し、`dim` を設定します。 |
| ArrayOfVector&lt;SparseFloatVector&gt; | サポート対象外 | StructArray フィールドでは、スパースベクトルサブフィールドはサポートされていません。 |
| Array&lt;String&gt; | サポート対象外 | `String` ではなく `VARCHAR` を使用してください。 |
| Array&lt;JSON&gt; | サポート対象外 | StructArray フィールドでは、JSON サブフィールドはサポートされていません。 |
| Array&lt;Geometry&gt; | サポート対象外 | StructArray フィールドでは、Geometry サブフィールドおよび GIS 関数はサポートされていません。 |
| Array&lt;Text&gt; | サポート対象外 | StructArray フィールドでは、Text サブフィールドはサポートされていません。 |
| Array&lt;Timestamptz&gt; | サポート対象外 | StructArray フィールドでは、Timestamptz サブフィールドおよび時間固有の式はサポートされていません。 |
| Array&lt;Array&gt; | サポート対象 | サブフィールドを `DataType.ARRAY` として定義し、スカラーの `element_type` と内部配列の `max_capacity` を指定します。各 Struct 要素は 1 つの内部配列を保持します。NULL の内部配列を許可するにはサブフィールドに `nullable=True` を設定し、内部の NULL 値を許可するには `element_nullable=True` を設定します。 |
| `Array` of `Array` of `Array`, `Array` of ベクトル, `Struct`, or `ArrayOfStruct` | サポート対象外 | Struct 内の配列のネストは 1 レベルに制限され、内部配列にベクトルを格納することはできず、ネストされた Struct または Array-of-Struct サブフィールドはサポートされていません。 |

## NULL 許容と動的スキーマの制限\{#nullable-and-dynamic-schema-limits}

次の表は、NULL を許容する StructArray の動作と StructArray フィールドの動的追加について説明します。これらは以下の提供状況の記述に従います。

| 機能 | 制限 |
| --- | --- |
| NULL を許容する StructArray フィールド | 以下の提供状況の記述に従い、StructArray の親に `nullable=True` を設定します。Struct サブフィールドを個別に NULL 許容に設定しないでください。 |
| Python での NULL 値 | Python で NULL の StructArray 値を挿入するには `None` を使用します。`Null` または `null` は使用しないでください。 |
| NULL の適用範囲 | NULL は StructArray フィールド全体に適用されます。たとえば、`chunks=None` は `chunks` が NULL を許容する場合にのみ有効です。 |
| 部分的に NULL の StructArray 値 | StructArray フィールドが有効な配列値を含む場合、同じ値内で NULL のサブフィールド配列と有効なサブフィールド配列を混在させないでください。 |
| 要素レベルの NULL | サポートされています。スカラー、ベクトル、または `ARRAY` サブフィールドでは、個々の Struct 要素で NULL 値を許可できます。スカラーまたはベクトルサブフィールドでは `nullable=True`、`ARRAY` サブフィールドでは `element_nullable=True` を指定します。行レベルの `nullable` 設定は引き続き StructArray の親から取得されます。サブフィールドに `nullable=True` を設定すると有効になるのは要素レベルの NULL であり、行レベルの NULL ではありません。 |
| NULL の Struct 要素 | Struct 要素自体を NULL にすることはできません（`[null, {...}]` など）。代わりに、その要素のサブフィールド値を NULL に設定してください。 |
| 省略されたサブフィールド | 要素単位で NULL を許容するサブフィールドは、Struct 要素から省略でき、Zilliz Cloud はその値を NULL として保存します。要素単位で NULL を許容しないサブフィールドは、すべての Struct 要素に存在する必要があります。 |
| StructArray フィールドの動的追加 | 以下の提供状況の記述に従います。 |
| 動的追加時の NULL 許容要件 | 既存のコレクションに追加する StructArray フィールドは、既存のエンティティに新しいフィールドの値がないため、NULL を許容する必要があります。 |
| 動的追加後の既存エンティティ | 既存のエンティティは、追加された StructArray フィールドに対して `null` を返します。 |
| サブフィールドの動的追加 | サポートされています。追加するサブフィールドは `nullable=True` で作成する必要があります。追加する `ARRAY` サブフィールドでは、内部配列内の NULL 値を許可するために、さらに `element_nullable=True` を指定します。既存のエンティティは、各 Struct 要素内の新しいサブフィールドに対して NULL を返し、StructArray フィールドが NULL のエンティティは NULL のままです。既存のサブフィールドは、後から `element_nullable` に変更できません。 |

Zilliz Cloud では、NULL を許容する StructArray フィールドと StructArray フィールドの動的追加は、Dedicated クラスターおよび On-Demand クラスターでサポートされています。動的に追加する StructArray フィールドは NULL を許容する必要があります。NULL を許容するベクトル配列は、Milvus v3.0.x と互換性のある Dedicated クラスターでサポートされています。詳細は、以下の追加機能を参照してください。

要素レベルの NULL 値、スカラー `ARRAY` サブフィールド、および既存の StructArray フィールドのサブフィールドの追加または削除は、Milvus v3.0.x と互換性のある Dedicated クラスターでサポートされています。

これらの機能は、On-Demand クラスターではまだ利用できません。

NULL を許容する StructArray フィールドの挿入例については、[Insert Data into StructArray Fields](./insert-struct-array) を参照してください。

## 挿入時の制限\{#insert-limits}

StructArray の挿入ペイロードには、次の制限があります。

| 制限 | 詳細 |
| --- | --- |
| ペイロードの形式 | StructArray フィールドは、`chunks: [{"text": "...", "emb": [...]}]` などの Struct オブジェクトの配列として挿入します。 |
| サブフィールド名 | 各 Struct オブジェクト内では、`chunks[text]` などのパスではなく、`text` や `emb` などのサブフィールド名を使用します。 |
| スキーマの整合性 | 各 Struct 要素は Struct スキーマと一致する必要があります。要素単位で NULL を許容するサブフィールドは、Struct 要素内で省略するか、`null` に設定できます。 |
| 容量 | 1 つのエンティティ内の Struct 要素数は、`max_capacity` を超えてはなりません。 |
| ベクトルの次元 | ベクトル値は、対応するベクトルサブフィールドに設定された `dim` と一致する必要があります。 |
| 検索モードの重複 | EmbeddingList 検索と要素レベルの検索の両方が必要な場合は、2 つの別々のベクトルサブフィールドにベクトルを書き込みます。 |

## インデックスとメトリクスの制限\{#index-and-metric-limits}

StructArray のベクトルサブフィールドには、EmbeddingList 検索または要素レベルの検索のいずれか用のインデックスを作成できます。各ベクトルフィールドまたはベクトルサブフィールドは 1 つのインデックスしか受け入れないため、同じベクトルサブフィールドで両方のメトリクスファミリーを使用することはできません。検索モードでは、次のメトリクスファミリーを使用します。

| 検索モード | メトリクスファミリー | 結果レベル |
| --- | --- | --- |
| EmbeddingList 検索 | `MAX_SIM`、`MAX_SIM_COSINE`、`MAX_SIM_IP`、`MAX_SIM_L2`、またはバイナリの `MAX_SIM_*` メトリクス | エンティティレベルの結果。 |
| 要素レベルの検索 | `L2`、`IP`、`COSINE`、`HAMMING`、`JACCARD` などの通常のベクトルメトリクス | 一致した要素のオフセットを含めることができる要素レベルの結果。 |

両方のモードが必要な場合は、別々のベクトルサブフィールドを使用します。たとえば、EmbeddingList 検索には `chunks[emb_list_vector]`、要素レベルの検索には `chunks[emb]` を使用します。

StructArray のベクトルサブフィールドは、デフォルトが 10 のコレクションレベル上限 `proxy.maxVectorFieldNum` に対してベクトルフィールドとしてカウントされます。ベクトルサブフィールドがコレクション内で唯一のベクトルフィールドである StructArray フィールドは有効であり、そのフィールドを削除するとコレクションにベクトルフィールドがなくなる場合は削除が拒否されます。ベクトルフィールドとベクトルサブフィールドの合計数を、対象バージョンとサービス階層の制限内に収めてください。

StructArray フィールドは、デフォルトが 256 のコレクションレベルフィールド上限 `proxy.maxFieldNum` にもカウントされます。各 StructArray フィールドは 1 にサブフィールド数を加えたものとしてカウントされます。動的フィールド（`$meta`）はカウントされません。この制限は、既存のコレクションにフィールドを追加する場合にも適用されます。

要素単位で NULL を許容するベクトルサブフィールドは、通常のベクトルメトリクスを使用する要素レベルの検索のみをサポートします。要素単位で NULL を許容するベクトルサブフィールドでは、`MAX_SIM*` メトリクス、EmbeddingList インデックス、EmbeddingList 検索は拒否され、`AUTOINDEX` はそれらに `MAX_SIM*` メトリクスを選択しません。NULL のベクトルは検索に参加しません。要素単位で NULL を許容するサブフィールドまたはスカラー `ARRAY` サブフィールドでは、スカラーインデックスはサポートされていません。

サポートされているインデックスタイプとメトリクスタイプのマトリックスについては、[Index StructArray Fields](./index-struct-array) を参照してください。

## 検索の制限\{#search-limits}

StructArray の検索動作には、次の制限があります。

| 検索動作 | サポートと制限 |
| --- | --- |
| 基本的な EmbeddingList 検索 | `MAX_SIM*` メトリクスでインデックスが作成された StructArray ベクトルサブフィールドでサポートされています。エンティティレベルの結果を返します。 |
| 基本的な要素レベルの検索 | 通常のベクトルメトリクスでインデックスが作成された StructArray ベクトルサブフィールドでサポートされています。一致した要素のオフセットを返すことができます。 |
| 範囲検索 | 検索モードと、対象バージョンのインデックスおよびメトリクス（index/metric）のサポート状況に応じてサポートされます。要素レベルの StructArray リクエストでのハイブリッド検索の範囲動作については、対象バージョンを確認してください。 |
| グループ化検索 | 要素レベルのグループ化検索では、オフセットを返すことができます。要素レベルの StructArray リクエストでのハイブリッド検索の group-by 動作は、バージョンによる制限があります。 |
| ハイブリッド検索 | ハイブリッド検索リクエストに StructArray のベクトルサブフィールドリクエストを含めることができるのは、対象バージョンがその検索の組み合わせをサポートしている場合のみです。各リクエストは引き続き、インデックスが作成されたベクトルサブフィールドのメトリクスファミリーに従います。 |
| オフセットの出力 | オフセットは、要素レベルの検索結果で利用できます。EmbeddingList 検索はエンティティレベルの結果を返し、要素のオフセットを主要な結果単位として使用しません。 |

## フィルターと演算子の制限\{#filter-and-operator-limits}

StructArray のスカラーフィルタリングは、`element_filter` や `MATCH_*` ファミリーなどの StructArray 演算子によって処理されます。述語の詳細なサポートマトリックスは、[StructArray Operators](./struct-array-filtering) にあります。

概要は次のとおりです。

<NextChannel action="exclude">

- `$[subfield]` は StructArray 演算子の内部でのみ使用してください。

- 行レベルのフィルター式では、StructArray のパスを直接参照することもできます。たとえば、1 つの要素位置には `chunks[0][section]`、要素数には `array_length(chunks)`、要素間のサブフィールド値には `array_contains(chunks[section], ...)`、NULL を許容する StructArray フィールドには `chunks is null` を使用します。

- スカラー述語にはスカラーサブフィールドを使用してください。

- ベクトルサブフィールドを `$[...]` のスカラー述語入力として使用しないでください。

- StructArray の要素レベル述語では、JSON パス構文、JSON 関数、テキストマッチ関数、Geometry / GIS 関数、Timestamptz 式はサポートされていません。スカラー `ARRAY` サブフィールドでは、`$[subfield]` に対して `array_contains`、`array_contains_any`、`array_contains_all`、`array_length` がサポートされ、すべてのサブフィールド型で `$[subfield] is null` / `is not null` がサポートされています。


- Struct 要素内のサブフィールド値が NULL の場合、要素の述語は false ではなく unknown になります。`element_filter` は述語が true の要素のみを保持し、`MATCH_*` は unknown の要素を一致なしとしてカウントします。詳細については、[StructArray Operators](./struct-array-filtering) を参照してください。


- 裸のブール式ではなく、`$[has_code] == true` などの明示的なブール比較を使用してください。

</NextChannel>

<NextChannel action="include">

- `$[subfield]` は StructArray 演算子の内部でのみ使用してください。

- 行レベルのフィルター式では、StructArray のパスを直接参照することもできます。たとえば、1 つの要素位置には `chunks[0][section]`、要素数には `array_length(chunks)`、要素間のサブフィールド値には `array_contains(chunks[section], ...)`、NULL を許容する StructArray フィールドには `chunks is null` を使用します。

- スカラー述語にはスカラーサブフィールドを使用してください。

- ベクトルサブフィールドを `$[...]` のスカラー述語入力として使用しないでください。

- JSON パス構文、JSON 関数、Geometry / GIS 関数、および Timestamptz 式は、StructArray の要素レベルの述語ではサポートされていません。`array_contains`、`array_contains_any`、`array_contains_all`、および `array_length` は、スカラー `ARRAY` サブフィールドの `$[subfield]` でサポートされ、`$[subfield] is null` / `is not null` はすべてのサブフィールド型でサポートされています。


- Milvus v3.0.x と互換性のあるクラスターでは、`TEXT_MATCH`、`PHRASE_MATCH`、`TEXT_MATCH_FUZZY` は、`enable_analyzer=True` と `enable_match=True` を設定したスカラー `VARCHAR` サブフィールドでサポートされています。ネストされた配列サブフィールドではサポートされていません。また、StructArray のテキストマッチサポート以前のバージョンが `VARCHAR` サブフィールドに保存したアナライザーフラグは、アップグレード後も非アクティブのままです。構文と要素ごとのマッチングセマンティクスについては、[Text matching on VARCHAR subfields](./struct-array-filtering#text-matching-on-varchar-subfields) を参照してください。

- Struct 要素内のサブフィールド値が NULL の場合、要素の述語は false ではなく unknown になります。`element_filter` は述語が true の要素のみを保持し、`MATCH_*` は unknown の要素を一致なしとしてカウントします。詳細については、[StructArray Operators](./struct-array-filtering) を参照してください。


- 裸のブール式ではなく、`$[has_code] == true` などの明示的なブール比較を使用してください。

</NextChannel>

<a id="import-limits"></a>
<a id="Import-limits"></a>

## インポートとストレージの制限\{#import-and-storage-limits}

| 制限 | 詳細 |
| --- | --- |
| ソースファイル形式 | JSON、JSONL、CSV、Parquet ファイルは StructArray フィールドを保持できます。NumPy ファイルはトップレベルのフィールドごとに 1 つのファイルを保持し、StructArray データを提供できません。StructArray フィールドを含むコレクションには JSON、CSV、または Parquet ファイルを使用してください。ファイルの形式については、[Prepare Source Data](./use-bulkwriter#structarray-fields-in-source-files) を参照してください。 |
| バックアップとスナップショットのインポート | バックアップの復元などの Binlog インポートと、スナップショットソースのインポートは、要素単位で NULL を許容するサブフィールドまたはスカラー `ARRAY` サブフィールドを含むコレクションでは拒否されます。 |

## クラスタータイプ別の StructArray 機能\{#structarray-features-across-cluster-types}

次の表は、外部コレクションとマネージドコレクションでサポートされる StructArray フィールド操作を詳しく比較したものです。

<table>
   <tr>
     <th rowspan="2"><p><strong>機能</strong></p></th>
     <th rowspan="2"><p><strong>Dedicated クラスター</strong></p><p><strong>マネージドコレクション</strong></p></th>
     <th colspan="2"><p><strong>On-Demand クラスター</strong></p></th>
   </tr>
   <tr>
     <th><p><strong>マネージドコレクション</strong></p></th>
     <th><p><strong>外部コレクション</strong></p></th>
   </tr>
   <tr>
     <td><p>StructArray フィールドを含むコレクションを作成</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>❌</p></td>
   </tr>
   <tr>
     <td><p>挿入、upsert、部分更新</p></td>
     <td><p>✅</p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
   </tr>
   <tr>
     <td><p>StructArray を使用した一括インポート</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>❌</p></td>
   </tr>
   <tr>
     <td><p>要素レベルの検索（範囲、グループ化、ハイブリッドなど）</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>❌</p></td>
   </tr>
   <tr>
     <td><p><code>ELEMENT_FILTER</code> と <code>MATCH_*</code> ファミリー</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>❌</p></td>
   </tr>
   <tr>
     <td><p>EmbeddingList 検索（<code>MAX_SIM</code> メトリクス）</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>❌</p></td>
   </tr>
   <tr>
     <td><p>StructArray フィールド全体を追加（NULL を許容する必要があります）</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>❌</p></td>
   </tr>
   <tr>
     <td><p>StructArray フィールド全体を削除</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>❌</p></td>
   </tr>
   <tr>
     <td><p>NULL を許容するサブフィールド（NULL を許容するベクトルなどの <code>element_nullable</code>）</p></td>
     <td><p>✅</p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
   </tr>
   <tr>
     <td><p>既存の StructArray にサブフィールドを追加</p></td>
     <td><p>✅</p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
   </tr>
   <tr>
     <td><p>サブフィールドを削除</p></td>
     <td><p>✅</p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
   </tr>
</table>

<NextChannel action="include">

バックアップと復元の手順については、[Milvus Backup](https://milvus.io/docs/milvus_backup_overview.md) を参照してください。

</NextChannel>

## 関連ページ\{#related-pages}

1. StructArray フィールドを作成するには、[Create a StructArray Field](./create-struct-array) を参照してください。

2. データを挿入するには、[Insert Data into StructArray Fields](./insert-struct-array) を参照してください。

3. ベクトルインデックスとスカラーインデックスを作成するには、[Index StructArray Fields](./index-struct-array) を参照してください。

4. StructArray のフィルター構文を確認するには、[StructArray Operators](./struct-array-filtering) を参照してください。
