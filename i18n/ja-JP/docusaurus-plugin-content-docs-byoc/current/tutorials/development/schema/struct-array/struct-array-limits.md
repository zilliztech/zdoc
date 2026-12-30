---
title: "StructArray の制限 | BYOC"
slug: /struct-array-limits
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "StructArray のサポート範囲は、スキーマ定義、挿入ペイロード、インデックス作成、検索モード、および StructArray 固有のフィルターにわたります。本番環境で StructArray の動作に依存する前に、このページを制限事項のリファレンスとして使用してください。 | BYOC"
type: origin
displayed_sidebar: default
token: shared-struct-array-limits
sidebar_label: "StructArray の制限"
sidebar_position: 5
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/schema/structarray-limits.md"

---

# StructArray の制限

StructArray のサポート範囲は、スキーマ定義、挿入ペイロード、インデックス作成、検索モード、および StructArray 固有のフィルターにわたります。本番環境で StructArray の動作に依存する前に、このページを制限事項のリファレンスとして使用してください。

StructArray の制限のほとんどは、StructArray スキーマモデル、ベクトルサブフィールド用に選択する検索モード、コレクションが実行されている Zilliz Cloud のバージョンという 3 つのうちのいずれかに起因します。

## 制限の概要\{#limits-at-a-glance}

StructArray の主な制限は以下の通りです。

| 領域 | 制限 |
| --- | --- |
| スキーマの構成 | Struct は Array フィールドの要素型としてのみ使用できます。Struct はトップレベルのコレクションフィールドとしてはサポートされていません。 |
| サブフィールドスキーマ | 同じ StructArray フィールド内のすべての Struct 要素は、1 つの事前定義された Struct スキーマを共有します。 |
| ネストされたサブフィールド | Struct には、ネストが 1 レベルのスカラー `ARRAY` サブフィールドを含めることができます。ネストされた `Struct`、`ArrayOfStruct`、および JSON サブフィールドは、どのバージョンでもサポートされていません。 |
| 容量 | `max_capacity` は必須であり、1 つのエンティティが StructArray フィールドに格納できる Struct 要素数を制限します。 |
| サブフィールドの変更 | 既存の StructArray フィールドに要素レベルの NULL を許容するサブフィールドを追加したり、サブフィールドを削除したりできます。 |
| サブフィールドのパス | インデックス、検索対象、出力フィールド、およびフィルターには、`chunks[emb]` などの `structArray[subfield]` パスを使用します。`chunks.emb` は使用しないでください。 |
| 挿入時の形式 | StructArray フィールドは、オブジェクトの配列として挿入します。挿入ペイロード内ではパス構文を使用しないでください。 |
| ベクトルインデックス | ベクトルフィールドまたはベクトルサブフィールドは、1 つのインデックスのみを受け入れます。EmbeddingList 検索と要素レベルの検索には、別々のベクトルサブフィールドを使用します。 |
| 関数 | StructArray フィールド内のフィールドまたはサブフィールドでは、フィールド関数はサポートされていません。 |
| NULL 許容フィールド | NULL 許容の StructArray フィールドはバージョンによって制限されます。行レベルの NULL は StructArray フィールド全体に適用されます。さらに、サブフィールドでは個々の Struct 要素内の NULL 値を許容できます。スカラーまたはベクトルサブフィールドでは `nullable=True`、配列サブフィールドでは `element_nullable=True` を設定します。Struct 要素自体を NULL にすることはできません。 |
| フィールドの動的追加 | 既存のコレクションへの StructArray フィールドの追加はバージョンによって制限され、追加するフィールドは NULL 許容である必要があります。 |

## スキーマの制限\{#schema-limits}

StructArray スキーマには以下の制限があります。

<NextChannel action="exclude">

| 制限 | 詳細 |
| --- | --- |
| Struct はトップレベルのフィールド型ではありません。 | StructArray フィールドは、`datatype=DataType.ARRAY`、`element_type=DataType.STRUCT`、および `struct_schema` を指定して作成します。 |
| すべての要素が 1 つのスキーマを共有します。 | StructArray フィールド内のすべての Struct 要素は、同じサブフィールドリストとサブフィールドのデータ型に従います。 |
| `max_capacity` は必須です。 | 1 つのエンティティ内の Struct 要素数は、StructArray フィールドに設定された `max_capacity` を超えてはなりません。 |
| スカラー `ARRAY` サブフィールドには、サブフィールドごとの `max_capacity` があります。 | スカラー `ARRAY` サブフィールドは内部配列の `max_capacity` を宣言し、内部配列がそのサブフィールドに宣言された容量を超える Struct 要素は Zilliz Cloud によって拒否されます。値はサブフィールド間で一致する必要はありません。この値は 0 より大きく、デフォルト値が 4096 の `proxy.maxArrayCapacity` を超えてはなりません。 |
| サブフィールドは変更できます。 | 要素レベルの NULL を許容するサブフィールドを追加するか、`chunks[lang]` などのパスを指定してサブフィールドを削除します。StructArray フィールドの最後のサブフィールド、コレクションの最後のベクトルフィールド、または関数で使用されているサブフィールドは削除できません。 |
| ネストされた Struct はサポートされていません。 | Struct には、ネストされた `Struct`、`ArrayOfStruct`、または JSON サブフィールドを含めることはできません。Struct には、ネストが 1 レベルのスカラー `ARRAY` サブフィールドを含めることができます。`ARRAY` サブフィールドにベクトルを格納することはできません。 |
| StructArray 内では関数がサポートされていません。 | StructArray フィールドまたはそのサブフィールドに対してフィールド関数を定義しないでください。 |
| StructArray フィールドではフィールドプロパティが制限されています。 | StructArray フィールドまたはサブフィールドパスに対する `alter_collection_field()` は、`mmap.enabled`、`field.description`、および `warmup` のみを受け入れます。`max_capacity` や `max_length` などのその他のプロパティは拒否されます。 |
| サブフィールドではテキスト分析がサポートされていません。 | Struct サブフィールドに `enable_match` または `enable_analyzer` を設定すると拒否されます。テキストインデックスはトップレベルのフィールドに対してのみ構築されます。 |

</NextChannel>

<NextChannel action="include">

| 制限 | 詳細 |
| --- | --- |
| Struct はトップレベルのフィールド型ではありません。 | StructArray フィールドは、`datatype=DataType.ARRAY`、`element_type=DataType.STRUCT`、および `struct_schema` を指定して作成します。 |
| すべての要素が 1 つのスキーマを共有します。 | StructArray フィールド内のすべての Struct 要素は、同じサブフィールドリストとサブフィールドのデータ型に従います。 |
| `max_capacity` は必須です。 | 1 つのエンティティ内の Struct 要素数は、StructArray フィールドに設定された `max_capacity` を超えてはなりません。 |
| スカラー `ARRAY` サブフィールドには、サブフィールドごとの `max_capacity` があります。 | スカラー `ARRAY` サブフィールドは内部配列の `max_capacity` を宣言し、内部配列がそのサブフィールドに宣言された容量を超える Struct 要素は Zilliz Cloud によって拒否されます。値はサブフィールド間で一致する必要はありません。この値は 0 より大きく、デフォルト値が 4096 の `proxy.maxArrayCapacity` を超えてはなりません。 |
| サブフィールドは変更できます。 | 要素レベルの NULL を許容するサブフィールドを追加するか、`chunks[lang]` などのパスを指定してサブフィールドを削除します。StructArray フィールドの最後のサブフィールド、コレクションの最後のベクトルフィールド、または関数で使用されているサブフィールドは削除できません。 |
| ネストされた Struct はサポートされていません。 | Struct には、ネストされた `Struct`、`ArrayOfStruct`、または JSON サブフィールドを含めることはできません。Struct には、ネストが 1 レベルのスカラー `ARRAY` サブフィールドを含めることができます。`ARRAY` サブフィールドにベクトルを格納することはできません。 |
| StructArray 内では関数がサポートされていません。 | StructArray フィールドまたはそのサブフィールドに対してフィールド関数を定義しないでください。 |
| StructArray フィールドではフィールドプロパティが制限されています。 | StructArray フィールドまたはサブフィールドパスに対する `alter_collection_field()` は、`mmap.enabled`、`field.description`、および `warmup` のみを受け入れます。`max_capacity` や `max_length` などのその他のプロパティは拒否されます。 |
| テキスト一致は、スカラー `VARCHAR` サブフィールドでのみ利用できます。 | Milvus v3.0.x と互換性のあるクラスターでは、`enable_analyzer=True` と `enable_match=True` の両方を設定したスカラー `VARCHAR` サブフィールドで `TEXT_MATCH`、`PHRASE_MATCH`、および `TEXT_MATCH_FUZZY` がサポートされます。Zilliz Cloud はテキストインデックスを自動的に構築します。 |

</NextChannel>

スキーマ作成の例については、[StructArray フィールドの作成](./create-struct-array) を参照してください。

## サポートされるサブフィールドのデータ型\{#supported-subfield-data-types}

StructArray のサブフィールドは、物理的な配列形式のストレージにマッピングされます。次の表に、サポートされる物理型とサポートされない物理型を示します。

| Struct サブフィールドの物理型 | サポート | 備考 |
| --- | --- | --- |
| Array&lt;Bool&gt; | サポート | サブフィールドを `DataType.BOOL` として定義します。 |
| Array&lt;Int8/Int16/Int32/Int64&gt; | サポート | サブフィールドを `DataType.INT8`、`DataType.INT16`、`DataType.INT32`、または `DataType.INT64` として定義します。 |
| Array&lt;Float/Double&gt; | サポート | サブフィールドを `DataType.FLOAT` または `DataType.DOUBLE` として定義します。 |
| Array&lt;VarChar&gt; | サポート | サブフィールドを `DataType.VARCHAR` として定義し、`max_length` を設定します。 |
| ArrayOfVector&lt;FloatVector&gt; | サポート | サブフィールドを `DataType.FLOAT_VECTOR` として定義し、`dim` を設定します。 |
| ArrayOfVector&lt;Float16Vector&gt; | サポート | サブフィールドを `DataType.FLOAT16_VECTOR` として定義し、`dim` を設定します。 |
| ArrayOfVector&lt;BFloat16Vector&gt; | サポート | サブフィールドを `DataType.BFLOAT16_VECTOR` として定義し、`dim` を設定します。 |
| ArrayOfVector&lt;Int8Vector&gt; | サポート | サブフィールドを `DataType.INT8_VECTOR` として定義し、`dim` を設定します。 |
| ArrayOfVector&lt;BinaryVector&gt; | サポート | サブフィールドを `DataType.BINARY_VECTOR` として定義し、`dim` を設定します。 |
| ArrayOfVector&lt;SparseFloatVector&gt; | 非サポート | StructArray フィールドではスパースベクトルサブフィールドはサポートされていません。 |
| Array&lt;String&gt; | 非サポート | `String` ではなく `VARCHAR` を使用します。 |
| Array&lt;JSON&gt; | 非サポート | StructArray フィールドでは JSON サブフィールドはサポートされていません。 |
| Array&lt;Geometry&gt; | 非サポート | StructArray フィールドでは Geometry サブフィールドおよび GIS 関数はサポートされていません。 |
| Array&lt;Text&gt; | 非サポート | StructArray フィールドではテキストサブフィールドはサポートされていません。 |
| Array&lt;Timestamptz&gt; | 非サポート | StructArray フィールドでは Timestamptz サブフィールドおよび時刻固有の式はサポートされていません。 |
| Array&lt;Array&gt; | サポート | サブフィールドを、スカラーの `element_type` と内部配列用の `max_capacity` を指定して `DataType.ARRAY` として定義します。各 Struct 要素は 1 つの内部配列を保持します。サブフィールドに `nullable=True` を設定すると内部配列に NULL を許容でき、`element_nullable=True` を設定すると内部配列内の NULL 値を許容できます。 |
| `Array` の `Array` の `Array`、ベクトルの `Array`、`Struct`、または `ArrayOfStruct` | 非サポート | Struct 内の Array ネストは 1 レベルに制限されており、内部配列にベクトルを格納することはできず、ネストされた Struct または Array-of-Struct サブフィールドはサポートされていません。 |

## NULL 許容と動的スキーマの制限\{#nullable-and-dynamic-schema-limits}

次の表では、後述の利用可否に関する説明を条件として、NULL 許容の StructArray の動作と StructArray フィールドの動的追加について説明します。

| 機能 | 制限 |
| --- | --- |
| NULL 許容の StructArray フィールド | 後述の利用可否に関する説明に従い、StructArray の親で `nullable=True` を設定します。Struct サブフィールドを個別に NULL 許容として構成しないでください。 |
| Python での NULL 値 | Python で NULL の StructArray 値を挿入するには、`None` を使用します。`Null` または `null` は使用しないでください。 |
| NULL のスコープ | NULL は StructArray フィールド全体に適用されます。たとえば、`chunks=None` は `chunks` が NULL 許容の場合にのみ有効です。 |
| 部分的に NULL の StructArray 値 | StructArray フィールドに有効な配列値が含まれる場合、同じ値内で NULL のサブフィールド配列と有効なサブフィールド配列を混在させないでください。 |
| 要素レベルの NULL | サポートされています。スカラー、ベクトル、または `ARRAY` サブフィールドでは、個々の Struct 要素内の NULL 値を許容できます。スカラーまたはベクトルサブフィールドでは `nullable=True`、`ARRAY` サブフィールドでは `element_nullable=True` を設定します。行レベルの `nullable` 設定は引き続き StructArray の親から取得されます。サブフィールドに `nullable=True` を設定すると、行レベルの NULL ではなく要素レベルの NULL が有効になります。 |
| NULL の Struct 要素 | Struct 要素自体を NULL にすることはできません（例: `[null, {...}]`）。代わりに、その要素のサブフィールド値を NULL に設定してください。 |
| 省略されたサブフィールド | Struct 要素から、要素レベルの NULL を許容するサブフィールドを省略でき、Zilliz Cloud はそのサブフィールドに NULL を格納します。要素レベルの NULL を許容しないサブフィールドは、すべての Struct 要素に存在する必要があります。 |
| StructArray フィールドの動的追加 | 後述の利用可否に関する説明を条件とします。 |
| 動的追加時の NULL 許容要件 | 既存のエンティティには新しいフィールドの値がないため、既存のコレクションに追加する StructArray フィールドは NULL 許容である必要があります。 |
| 動的追加後の既存エンティティ | 既存のエンティティは、追加された StructArray フィールドに対して `null` を返します。 |
| サブフィールドの動的追加 | サポートされています。追加するサブフィールドは `nullable=True` を指定して作成する必要があります。追加する `ARRAY` サブフィールドでは、内部配列内の NULL 値を許容するためにさらに `element_nullable=True` を指定します。既存のエンティティは、各 Struct 要素の新しいサブフィールドに対して NULL を返し、StructArray フィールドが NULL であるエンティティは NULL のままです。既存のサブフィールドを後から `element_nullable` に変更することはできません。 |

Zilliz Cloud では、NULL 許容の StructArray フィールドと StructArray フィールドの動的追加が、Dedicated クラスターおよび On-Demand クラスターでサポートされています。動的に追加する StructArray フィールドは NULL 許容である必要があります。NULL 許容のベクトル配列は、Milvus v3.0.x と互換性のある Dedicated クラスターでサポートされています。追加の機能については以下を参照してください。

要素レベルの NULL 値、スカラー `ARRAY` サブフィールド、および既存の StructArray フィールドへのサブフィールドの追加または削除は、Milvus v3.0.x と互換性のある Dedicated クラスターでサポートされています。

これらの機能は、On-Demand クラスターではまだ利用できません。

NULL 許容の StructArray フィールドを使用した挿入例については、[StructArray フィールドへのデータの挿入](./insert-struct-array) を参照してください。

## 挿入の制限\{#insert-limits}

StructArray の挿入ペイロードには以下の制限があります。

| 制限 | 詳細 |
| --- | --- |
| ペイロードの形式 | StructArray フィールドは、`chunks: [{"text": "...", "emb": [...]}]` などの Struct オブジェクトの配列として挿入します。 |
| サブフィールド名 | 各 Struct オブジェクト内では、`chunks[text]` などのパスではなく、`text` や `emb` などのサブフィールド名を使用します。 |
| スキーマとの整合性 | 各 Struct 要素は Struct スキーマに一致する必要があります。要素レベルの NULL を許容するサブフィールドは、Struct 要素内で省略するか、`null` に設定できます。 |
| 容量 | 1 つのエンティティ内の Struct 要素数は、`max_capacity` を超えてはなりません。 |
| ベクトルの次元 | ベクトル値は、それぞれのベクトルサブフィールドに設定された `dim` と一致する必要があります。 |
| 検索モードの重複 | EmbeddingList 検索と要素レベルの検索の両方が必要な場合は、2 つの別々のベクトルサブフィールドにベクトルを書き込みます。 |

## インデックスとメトリクスの制限\{#index-and-metric-limits}

StructArray のベクトルサブフィールドは、EmbeddingList 検索または要素レベルの検索のいずれか用にインデックスを作成できます。各ベクトルフィールドまたはベクトルサブフィールドは 1 つのインデックスのみを受け入れるため、同じベクトルサブフィールドで両方のメトリクスファミリーを使用することはできません。検索モードでは、次のメトリクスファミリーを使用します。

| 検索モード | メトリクスファミリー | 結果レベル |
| --- | --- | --- |
| EmbeddingList 検索 | `MAX_SIM`、`MAX_SIM_COSINE`、`MAX_SIM_IP`、`MAX_SIM_L2`、またはバイナリ `MAX_SIM_*` メトリクス | エンティティレベルの結果です。 |
| 要素レベルの検索 | `L2`、`IP`、`COSINE`、`HAMMING`、`JACCARD` などの通常のベクトルメトリクス | 一致した要素のオフセットを含めることができる要素レベルの結果です。 |

両方のモードが必要な場合は、別々のベクトルサブフィールドを使用します。たとえば、EmbeddingList 検索には `chunks[emb_list_vector]`、要素レベルの検索には `chunks[emb]` を使用します。

StructArray のベクトルサブフィールドは、デフォルト値が 10 のコレクションレベルの制限 `proxy.maxVectorFieldNum` に対してベクトルフィールドとしてカウントされます。ベクトルサブフィールドがコレクション内の唯一のベクトルフィールドである StructArray フィールドは有効であり、そのようなフィールドを削除するとコレクションにベクトルフィールドが残らなくなる場合は、削除が拒否されます。ベクトルフィールドとベクトルサブフィールドの合計数を、対象バージョンとサービス階層の制限内に収めてください。

StructArray フィールドは、デフォルト値が 256 のコレクションレベルのフィールド制限 `proxy.maxFieldNum` にもカウントされます。各 StructArray フィールドは、1 にそのサブフィールドの数を加えた値としてカウントされます。動的フィールド（`$meta`）はカウントされません。この制限は、既存のコレクションにフィールドを追加する場合にも適用されます。

要素レベルの NULL を許容するベクトルサブフィールドは、通常のベクトルメトリクスを使用する要素レベルの検索のみをサポートします。要素レベルの NULL を許容するベクトルサブフィールドでは、`MAX_SIM*` メトリクス、EmbeddingList インデックス、および EmbeddingList 検索は拒否され、`AUTOINDEX` はそれらに `MAX_SIM*` メトリクスを選択しません。NULL ベクトルは検索に参加しません。スカラーインデックスは、要素レベルの NULL を許容するサブフィールドまたはスカラー `ARRAY` サブフィールドではサポートされていません。

サポートされるインデックスタイプとメトリクスタイプのマトリックスについては、[StructArray フィールドのインデックス作成](./index-struct-array) を参照してください。

## 検索の制限\{#search-limits}

StructArray の検索動作には以下の制限があります。

| 検索動作 | サポートと制限 |
| --- | --- |
| 基本的な EmbeddingList 検索 | `MAX_SIM*` メトリクスでインデックスが作成された StructArray のベクトルサブフィールドでサポートされています。エンティティレベルの結果を返します。 |
| 基本的な要素レベルの検索 | 通常のベクトルメトリクスでインデックスが作成された StructArray のベクトルサブフィールドでサポートされています。一致した要素のオフセットを返すことができます。 |
| 範囲検索 | 対象バージョンの検索モードおよびインデックス/metric のサポート状況に応じてサポートされています。要素レベルの StructArray リクエストにおけるハイブリッド検索の範囲動作については、対象バージョンを確認してください。 |
| グループ化検索 | 要素レベルのグループ化検索はオフセットを返すことができます。要素レベルの StructArray リクエストに対するハイブリッド検索のグループ化動作はバージョンによって制限されます。 |
| ハイブリッド検索 | ハイブリッド検索リクエストには、対象バージョンがその検索の組み合わせをサポートしている場合に限り、StructArray のベクトルサブフィールドへのリクエストを含めることができます。各リクエストは引き続き、インデックスが作成されたベクトルサブフィールドのメトリクスファミリーに従います。 |
| オフセットの出力 | オフセットは要素レベルの検索結果で使用できます。EmbeddingList 検索はエンティティレベルの結果を返し、要素のオフセットを主要な結果単位として使用しません。 |

## フィルターと演算子の制限\{#filter-and-operator-limits}

StructArray のスカラーフィルタリングは、`element_filter` や `MATCH_*` ファミリーなどの StructArray 演算子によって処理されます。詳細な述語サポートマトリックスは、[StructArray 演算子](./struct-array-filtering) に記載されています。

概要は以下の通りです。

<NextChannel action="exclude">

- `$[subfield]` は StructArray 演算子内でのみ使用します。

- 行レベルのフィルター式では、StructArray パスを直接参照することもできます。1 つの要素位置には `chunks[0][section]`、要素数には `array_length(chunks)`、要素間のサブフィールド値には `array_contains(chunks[section], ...)`、NULL 許容の StructArray フィールドには `chunks is null` を使用します。

- スカラー述語にはスカラーサブフィールドを使用します。

- ベクトルサブフィールドを `$[...]` スカラー述語の入力として使用しないでください。

- JSON パス構文、JSON 関数、テキスト一致関数、Geometry / GIS 関数、および Timestamptz 式は、StructArray の要素レベルの述語ではサポートされていません。`array_contains`、`array_contains_any`、`array_contains_all`、および `array_length` は、スカラー `ARRAY` サブフィールドの `$[subfield]` でサポートされ、`$[subfield] is null` / `is not null` はすべてのサブフィールド型でサポートされています。


- Struct 要素内のサブフィールド値が NULL の場合、その要素の述語は false ではなく unknown になります。`element_filter` は述語が true の要素のみを保持し、`MATCH_*` は unknown の要素を不一致としてカウントします。詳細については、[StructArray 演算子](./struct-array-filtering) を参照してください。


- `$[has_code] == true` などの明示的なブール比較を、裸のブール式よりも優先してください。

</NextChannel>

<NextChannel action="include">

- `$[subfield]` は StructArray 演算子内でのみ使用します。

- 行レベルのフィルター式では、StructArray パスを直接参照することもできます。1 つの要素位置には `chunks[0][section]`、要素数には `array_length(chunks)`、要素間のサブフィールド値には `array_contains(chunks[section], ...)`、NULL 許容の StructArray フィールドには `chunks is null` を使用します。

- スカラー述語にはスカラーサブフィールドを使用します。

- ベクトルサブフィールドを `$[...]` スカラー述語の入力として使用しないでください。

- JSON パス構文、JSON 関数、Geometry / GIS 関数、および Timestamptz 式は、StructArray の要素レベルの述語ではサポートされていません。`array_contains`、`array_contains_any`、`array_contains_all`、および `array_length` は、スカラー `ARRAY` サブフィールドの `$[subfield]` でサポートされ、`$[subfield] is null` / `is not null` はすべてのサブフィールド型でサポートされています。


- Milvus v3.0.x と互換性のあるクラスターでは、`TEXT_MATCH`、`PHRASE_MATCH`、および `TEXT_MATCH_FUZZY` は、`enable_analyzer=True` および `enable_match=True` を設定したスカラー `VARCHAR` サブフィールドでサポートされています。ネストされた配列サブフィールドではサポートされていません。また、StructArray のテキスト一致サポートより前のバージョンが `VARCHAR` サブフィールドに保存したアナライザーフラグは、アップグレード後も非アクティブのままです。構文および要素ごとの一致のセマンティクスについては、[VARCHAR サブフィールドでのテキスト一致](./struct-array-filtering#text-matching-on-varchar-subfields) を参照してください。

- Struct 要素内のサブフィールド値が NULL の場合、その要素の述語は false ではなく unknown になります。`element_filter` は述語が true の要素のみを保持し、`MATCH_*` は unknown の要素を不一致としてカウントします。詳細については、[StructArray 演算子](./struct-array-filtering) を参照してください。


- `$[has_code] == true` などの明示的なブール比較を、裸のブール式よりも優先してください。

</NextChannel>

<a id="import-limits"></a>
<a id="Import-limits"></a>

## インポートとストレージの制限\{#import-and-storage-limits}

| 制限 | 詳細 |
| --- | --- |
| ソースファイル形式 | JSON、JSONL、CSV、および Parquet ファイルは StructArray フィールドを格納できます。NumPy ファイルはトップレベルフィールドごとに 1 ファイルを保持し、StructArray データを提供できないため、StructArray フィールドを持つコレクションには JSON、CSV、または Parquet ファイルを使用してください。ファイルの形式については、[ソースデータの準備](./use-bulkwriter#structarray-fields-in-source-files) を参照してください。 |
| バックアップとスナップショットのインポート | バックアップの復元などの Binlog インポート、およびスナップショットソースのインポートは、要素レベルの NULL を許容するサブフィールドまたはスカラー `ARRAY` サブフィールドを持つコレクションでは拒否されます。 |

## クラスタータイプ別の StructArray 機能\{#structarray-features-across-cluster-types}

次の表では、外部コレクションとマネージドコレクションでサポートされる StructArray フィールド操作を詳しく比較します。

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
     <td><p>StructArray フィールドを持つコレクションを作成</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>❌</p></td>
   </tr>
   <tr>
     <td><p>挿入、アップサート、または部分更新</p></td>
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
     <td><p>要素レベルの検索（範囲検索、グループ化検索、ハイブリッド検索など）</p></td>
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
     <td><p>StructArray フィールド全体を追加（NULL 許容である必要があります）</p></td>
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
     <td><p>NULL 許容サブフィールド（<code>element_nullable</code>、NULL 許容のベクトルなど）</p></td>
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

1. StructArray フィールドを作成するには、[StructArray フィールドの作成](./create-struct-array) を参照してください。

2. データを挿入するには、[StructArray フィールドへのデータの挿入](./insert-struct-array) を参照してください。

3. ベクトルインデックスとスカラーインデックスを作成するには、[StructArray フィールドのインデックス作成](./index-struct-array) を参照してください。

4. StructArray のフィルター構文を確認するには、[StructArray 演算子](./struct-array-filtering) を参照してください。
