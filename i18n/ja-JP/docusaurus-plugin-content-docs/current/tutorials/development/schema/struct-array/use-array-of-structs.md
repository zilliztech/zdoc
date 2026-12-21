---
title: "StructArray の概要 | Cloud"
slug: /use-array-of-structs
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "1 つのエンティティに、多数のチャンクを含む 1 つのドキュメント、多数の視覚パッチを含む 1 つのページ、多数のクリップを含む 1 つの動画など、構造化された要素の順序付きリストを保存する必要がある場合は、StructArray を使用します。StructArray は、各要素内のフィールドに対するベクトル検索とスカラーフィルタリングを可能にしながら、これらの要素を親エンティティ内に保持します。 | Cloud"
type: origin
displayed_sidebar: default
token: shared-use-array-of-structs
sidebar_label: "概要"
sidebar_position: 1
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/schema/array-of-structs.md"

---

import Admonition from '@theme/Admonition';

# StructArray の概要

1 つのエンティティに、多数のチャンクを含む 1 つのドキュメント、多数の視覚パッチを含む 1 つのページ、多数のクリップを含む 1 つの動画など、構造化された要素の順序付きリストを保存する必要がある場合は、StructArray を使用します。StructArray は、各要素内のフィールドに対するベクトル検索とスカラーフィルタリングを可能にしながら、これらの要素を親エンティティ内に保持します。

## StructArray とは\{#what-is-structarray}

**StructArray**（構造体の配列とも呼ばれます）は、各エンティティに Struct 要素の順序付きセットを保存します。配列内のすべての Struct 要素は同じスキーマに従います。Struct 要素には、スカラーサブフィールド、ベクトルサブフィールド、およびスカラー配列サブフィールドを含めることができます。


たとえば、コレクションは 1 つの記事をエンティティとして保存し、そのチャンクを `chunks` という名前の StructArray フィールドに保存できます。各チャンクには、テキスト、セクションメタデータ、品質スコア、および 1 つ以上のベクトル埋め込みを含めることができます。

```json
{
  "doc_id": 1,
  "title": "Vector search tuning guide",
  "category": "search",
  "title_vector": [0.10, 0.20, 0.30, 0.40],
  "chunks": [
    {
      "text": "Use HNSW efSearch to trade recall for latency.",
      "section": "index",
      "page": 1,
      "quality_score": 0.92,
      "has_code": true,
      "emb_list_vector": [0.11, 0.21, 0.31, 0.41],
      "emb": [0.12, 0.20, 0.33, 0.39]
    },
    {
      "text": "Range search returns vectors within a distance boundary.",
      "section": "search",
      "page": 2,
      "quality_score": 0.86,
      "has_code": false,
      "emb_list_vector": [0.18, 0.23, 0.29, 0.36],
      "emb": [0.19, 0.24, 0.30, 0.37]
    }
  ]
}
```

<Admonition type="info" icon="📘" title="Notes">

この例の 2 つのベクトルサブフィールドは、同じチャンクを 2 つの検索観点から表しています。`chunks[emb_list_vector]` は `MAX_SIM*` メトリクスを使用する EmbeddingList 検索向けで、`chunks[emb]` は `COSINE`、`IP`、`L2` などの通常のベクトルメトリクスを使用する要素レベルの検索向けです。

</Admonition>

## StructArray を使用する場合\{#when-to-use-structarray}

返す対象の自然な単位が、検索またはフィルタリングする対象の自然な単位よりも大きい場合は、StructArray を使用します。

| ユースケース | StructArray が役立つ理由 | 一般的な StructArray フィールド |
| --- | --- | --- |
| ドキュメント検索 | 1 つのドキュメントをエンティティとして保存しながら、そのチャンクを横断して検索します。 | `chunks` |
| レイトインタラクション検索 | ドキュメントまたはページを埋め込みリストとして保存し、`MAX_SIM*` でスコアリングします。 | `chunks[emb_list_vector]` または `patches[emb]` |
| 要素レベルの検索 | 最も関連性の高いチャンク、クリップ、パッチ、または観測を、配列オフセットも含めて返します。 | `chunks[emb]` |
| 構造化フィルタリング | セクション、スコア、ページ、フラグなど、Struct 要素内のスカラーサブフィールドでフィルタリングします。 | `chunks[section]`、`chunks[quality_score]` |
| 重複する親結果の削減 | 各子を個別の行として保存するのではなく、子要素を同じ親エンティティの下に保持します。 | `chunks`、`clips`、`patches` |

## 判断マトリクス\{#decision-matrix}

以下のマトリクスを使用して、適切な StructArray パスを選択します。

| 目的 | 推奨パス | 結果の粒度 | ここから開始 |
| --- | --- | --- | --- |
| 多数の構造化された子を持つ 1 つの親オブジェクトをモデル化します。 | StructArray フィールドを作成します。 | エンティティに順序付きの Struct 要素が含まれます。 | [StructArray フィールドを作成する](./create-struct-array) |
| ネストされた子データを持つ親レコードを挿入します。 | StructArray フィールドが Struct オブジェクトのリストであるエンティティを挿入します。 | エンティティ単位の挿入 | [StructArray フィールドにデータを挿入する](./insert-struct-array) |
| ColBERT、ColPali、またはドキュメントレベルのレイトインタラクション検索を実行します。 | `MAX_SIM*` インデックスを使用した EmbeddingList 検索を使用します。 | エンティティレベル | [埋め込みリストで検索する](./tutorial-colbert-colpali) |
| 個々のチャンク、クリップ、またはパッチを検索します。 | 通常のベクトルメトリクスを使用して要素レベルの検索を行います。 | Struct 要素レベル（利用可能な場合はオフセット付き） | [StructArray を使用した基本的なベクトル検索](./search-with-struct-array) |
| 要素レベルのベクトル検索を、スカラー条件に一致する要素に限定します。 | `element_filter` を使用します。 | 要素レベルのフィルタリングであり、結果の形式は検索タイプによって異なります。 | [StructArray を使用したフィルタリング検索](./filtered-search-with-struct-arrays) |
| 条件を満たす Struct 要素の数に基づいてエンティティを選択します。 | `MATCH_ANY`、`MATCH_ALL`、`MATCH_LEAST`、`MATCH_MOST`、または `MATCH_EXACT` を使用します。 | エンティティレベル | [StructArray 演算子](./struct-array-filtering) |
| StructArray のベクトルサブフィールドにスコアまたは距離の境界を使用します。 | 要素レベルの範囲検索を使用します。 | Struct 要素レベル | [StructArray を使用した範囲検索](./range-search-with-struct-arrays) |
| 要素レベルの検索後、親エンティティごとに最大 1 件の結果を返します。 | 主キーによるグループ化検索を使用します。 | グループ化後のエンティティレベル | [StructArray を使用したグループ化検索](./grouping-search-with-struct-array) |
| StructArray の要素検索を別のベクトルフィールドと組み合わせます。 | 1 つの AnnSearchRequest で StructArray のベクトルサブフィールドを対象とするハイブリッド検索を使用します。 | 要素レベルのサブ検索、エンティティレベルの再ランキング | [StructArray を使用したハイブリッド検索](./hybrid-search-with-struct-array) |

## 2 つの検索モデルを理解する\{#understand-the-two-search-models}

<table>
  <thead>
    <tr>
      <th scope="col"><h3 id="embeddinglist-search">EmbeddingList 検索</h3></th>
      <th scope="col"><h3 id="element-level-search">要素レベルの検索</h3></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>
        <p>EmbeddingList 検索は、StructArray のベクトルサブフィールド内のベクトルを、親エンティティの 1 つの埋め込みリストとして扱います。クエリも埋め込みリストです。Zilliz Cloud は、<code>MAX_SIM*</code> メトリクスを使用してクエリの埋め込みリストと保存済みの埋め込みリストを比較し、一致するエンティティを返します。</p>
        <ul>
          <li>クエリデータ：埋め込みリスト。</li>
          <li>メトリクスファミリー：<code>MAX_SIM*</code>。</li>
          <li>結果の粒度：エンティティレベル。</li>
          <li>最適な用途：ドキュメントレベルまたはページレベルのレイトインタラクション検索。</li>
        </ul>
      </td>
      <td>
        <p>要素レベルの検索は、各 Struct 要素を独立したベクトル検索候補として扱います。各ヒットは StructArray フィールド内で一致した要素を表し、グループ化されていない結果では、要素のオフセットが公開されることがあります。</p>
        <ul>
          <li>クエリデータ：通常のベクトル。</li>
          <li>メトリクスファミリー：通常のベクトルメトリクス。</li>
          <li>結果の粒度：Struct 要素レベル。</li>
          <li>最適な用途：チャンクレベル、クリップレベル、またはパッチレベルの検索。</li>
        </ul>
      </td>
    </tr>
  </tbody>
</table>

<Admonition type="warning" icon="🚧" title="Warning">

コレクションで EmbeddingList 検索と要素レベルの検索の両方が必要な場合は、2 つの別個のベクトルサブフィールドを使用します。ベクトルフィールドまたはベクトルサブフィールドは 1 つのインデックスしか受け入れません。また、2 つの検索モードには異なるメトリクスファミリーが必要です。

</Admonition>

## ドキュメントマップ\{#documentation-map}

StructArray のドキュメントは、モデリングページと検索ページに分かれています。モデリングページは、データを定義して準備するために使用します。検索ページは、適切な検索およびフィルタリングの動作を選択するために使用します。

| 領域 | ページ | 用途 |
| --- | --- | --- |
| モデリング | [StructArray フィールドを作成する](./create-struct-array) | Struct スキーマを定義し、StructArray フィールドを追加します。 |
| モデリング | [StructArray フィールドにデータを挿入する](./insert-struct-array) | ネストされた StructArray データを準備して挿入します。 |
| モデリング | [StructArray フィールドにインデックスを作成する](./index-struct-array) | StructArray サブフィールドにベクトルインデックスとスカラーインデックスを作成します。 |
| リファレンス | [StructArray の制限](./struct-array-limits) | スキーマ、データ型、インデックス、検索、フィルタリング、およびバージョンの制限を確認します。 |
| 検索 | [StructArray を使用した基本的なベクトル検索](./search-with-struct-array) | EmbeddingList 検索と要素レベルのベクトル検索を比較します。 |
| 検索 | [StructArray を使用した範囲検索](./range-search-with-struct-arrays) | StructArray のベクトルサブフィールドで範囲制約を使用します。 |
| 検索 | [StructArray を使用したグループ化検索](./grouping-search-with-struct-array) | 要素レベルの検索結果を主キーでグループ化します。 |
| 検索 | [StructArray を使用したハイブリッド検索](./hybrid-search-with-struct-array) | StructArray の要素レベルの検索を他のベクトル検索と組み合わせます。 |
| 検索 | [StructArray を使用したフィルタリング検索](./filtered-search-with-struct-arrays) | 検索、クエリ、およびハイブリッド検索で StructArray フィルターを使用します。 |
| 検索 | [埋め込みリストで検索する](./tutorial-colbert-colpali) | StructArray を使用して ColBERT および ColPali スタイルの検索システムを構築します。 |
| フィルター | [StructArray 演算子](./struct-array-filtering) | `element_filter`、`MATCH_*` 演算子、および行レベルの StructArray パス述語の構文を参照します。 |

## 最初に確認する主な制限事項\{#key-limits-to-check-first}

- Struct は、Array フィールドの要素型として使用できます。トップレベルのコレクションフィールドとしては使用されません。

- 同じ StructArray フィールド内のすべての Struct 要素は、1 つの定義済みスキーマを共有します。

- ベクトルサブフィールドにはインデックスが必要です。EmbeddingList 検索は `MAX_SIM*` メトリクスを使用し、要素レベルの検索は通常のベクトルメトリクスを使用します。

- `element_filter` と `MATCH_*` は、StructArray フィールド内のスカラーサブフィールド用です。`$[subfield]` は、これらの演算子内でのみ使用します。行レベルのフィルターでは、`chunks[0][section]`、`array_length(chunks)`、`array_contains(chunks[section], ...)` など、StructArray パスを直接参照することもできます。

- 一部の検索の組み合わせは、バージョンによって制限されるか、モード固有です。範囲検索、グループ化検索、ハイブリッド検索、NULL 許容フィールド、動的に追加されたフィールド、要素レベルの NULL 値、配列サブフィールド、またはサブフィールドの追加と削除に依存する前に、[StructArray の制限](./struct-array-limits) を確認してください。

## 次のステップ\{#next-steps}

1. スキーマを設計するには、[StructArray フィールドを作成する](./create-struct-array) を参照してください。

2. データを準備するには、[StructArray フィールドにデータを挿入する](./insert-struct-array) を参照してください。

3. インデックスを選択するには、[StructArray フィールドにインデックスを作成する](./index-struct-array) を参照してください。

4. StructArray のベクトルサブフィールドを検索するには、[StructArray を使用した基本的なベクトル検索](./search-with-struct-array) から開始してください。

5. StructArray のスカラーサブフィールドをフィルタリングするには、[StructArray 演算子](./struct-array-filtering) と [StructArray を使用したフィルタリング検索](./filtered-search-with-struct-arrays) を参照してください。
