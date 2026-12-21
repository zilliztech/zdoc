---
title: "Membership Match | BYOC"
slug: /membership-match
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コンパクトな Bloom フィルターまたは正確な Roaring ビットマップを使用して大規模なメンバーセットに対してエンティティをフィルタリングする方法を、構文、SDK リクエストパターン、削除セマンティクス、運用上の制限とともに説明します。 | BYOC"
type: origin
displayed_sidebar: default
token: shared-membership-match
sidebar_label: "Membership Match"
sidebar_position: 10
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/search-query-get/boolean/membership-match.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Membership Match

## 概要\{#overview}

Membership Match は、スカラーフィールドの値が呼び出し元から提供されたセットに属するかどうかをテストしてエンティティをフィルタリングします。クライアントはコンパクトなバイナリのメンバーシップフィルター blob を構築し、式テンプレートの値として渡します。

これは大規模な `IN [...]` リストを置き換えます。`IN` フィルターはすべてのメンバーをリクエストにシリアル化するため、メンバーセットが十分に大きい場合はプロキシの gRPC 受信上限を超える可能性があります。`membership_match` を使用すると、プロキシは blob を検証し、メンバーリストを再構築せずにクエリプランに埋め込みます。

![Membership Match のワークフロー：クライアントが再利用可能な blob を構築し、プロキシが検証し、QueryNodes が評価します。](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/5a9fedf816fa322ae154f07a5486825aa8661c6990848cbf7b86e81166d89806.jpg)

図は固定された役割分担を示しています。クライアントは blob を一度構築して複数のリクエストで再利用し、プロキシはエンベロープとサイズ上限を検証して blob をクエリプランにそのまま埋め込み、QueryNodes はプランを生データまたはインデックスに対して評価します。

このオペレーターには、正確性の保証が異なる2つのエンコーディングがあります。

- **Bloom**（`type=bloom`）：近似メンバーシップです。偽陽性は発生する可能性がありますが、有効なフィルターでは偽陰性は想定されません。主な用途は、偶発的な偽陽性が許容される大規模なオーディエンスフィルターまたは除外フィルターです。
- **Roaring**（`type=roaring`）：整数値に対する正確なメンバーシップです。主な用途は、ACL、テナントの可視性、コンプライアンスフィルター、ID セットによる削除操作です。

**Bloom** メンバーシップを認可の判断や破壊的な削除に使用しないでください。偽陽性が発生すると、エンティティが公開されたり、意図したセットに含まれないエンティティが削除されたりする可能性があります。

### 運用チェックリスト\{#operational-checklist}

- 対象フィールドの型を確認し、同じ値ドメインから blob を構築してください。
- 偽陽性が許容される場合にのみ Bloom を選択してください。
- ACL、コンプライアンス、テナント分離、削除操作には Roaring を選択してください。
- 大規模な blob は一度構築して再利用し、リクエストごとに再構築しないでください。
- blob サイズはメンバー数ではなく、シリアル化後のバイト数で見積もってください。
- 混在バージョンのクラスターでは、`membership_match` を有効にする前に、プロキシから先にローリングアップグレードを完了してください。
- 破壊的なワークフローを有効にする前に、本番以外のコレクションで式をテストしてください。

## 式の構文\{#expression-syntax}

```text
membership_match(<field>, {<template>}, type=bloom)
membership_match(<field>, {<template>}, type=roaring)
membership_match(<field>, {<template>})
not membership_match(<field>, {<template>}, type=bloom)
```

2 番目の引数はテンプレートのプレースホルダーです。SDK は、クライアントが構築したフィルター blob を含む protobuf `bytes` としてプレースホルダー値を提供します。コードとログで意図した正確性の契約を確認できるよう、本番環境の式では `type` を明示してください。

`type` 引数は省略可能です。すべての blob には自己記述型のマジックヘッダーが含まれ、Bloom では `MBF1`、Roaring では `MRB1` です。`type` を省略すると、サーバーはヘッダーを検査します。blob ヘッダーと競合する明示的な `type` はリクエストエラーとして拒否され、不明なヘッダーまたは切り詰められたヘッダーはフェイルクローズ状態になります。

## エンコーディングを選択する\{#choose-the-encoding}

偽陽性が許容される場合は Bloom を使用します。Bloom は符号付き整数フィールド(**INT8**/**16**/**32**/**64**), **VARCHAR** フィールド、**JSON** パスを受け付けます。Bloom フィルターは正確な許可リストではありません。

`fpr`（偽陽性率）は、値が一度も挿入されていないのに Bloom フィルターがその値をメンバーとして報告する確率です。`fpr=0.005` は、メンバーでない値が約 200 個に 1 個の割合で誤って存在すると報告されることを意味します。fpr を低くすると blob は大きくなります。

すべての一致が正確である必要がある場合は **Roaring** を使用します。**Roaring** は符号付き整数フィールドのみを受け付けます。メンバーはシリアル化前に **INT64** へ符号拡張されるため、INT8 の -1 と INT64 の -1 は同じメンバーです。UUID やその他の文字列フィールドには使用しないでください。

| 項目 | Bloom（type=bloom） | Roaring（type=roaring） |
|-|-|-|
| 精度 | 近似的で、偽陽性が発生する可能性がありますが、偽陰性は発生しません。 | 正確で、偽陽性も偽陰性も発生しません。 |
| フィールド | INT8/16/32/64, VARCHAR、JSON パス | 符号付き INT8/16/32/64 のみ |
| blob サイズ | メンバー数と FPR。FPR 0.005 ではメンバーあたり約 11 ビット。本体は 2 のべき乗 | 値の分布。高密度セットははるかに小さく圧縮され、ランダムな 64 ビット値は high-container の上限である 262,144 に達します。 |
| 削除 | 解析時に拒否されます。 | 許可されます。 |
| 主な用途 | オーディエンスフィルターと除外フィルター | ACL、コンプライアンス、テナント分離、ID セットによる削除 |

**JSON** パスは行ごとに厳密に型付けされます。**JSON** 文字列は **VARCHAR** 値として、**JSON** 整数は **INT64** 値としてプローブされ、**JSON** の倍精度浮動小数点値は整数メンバーと一致しません。これは、5.0 が 5 と等しくなる正確な `IN` とは異なります。ライターが整数を浮動小数点としてエンコードする場合は、書き込み時に正規化するか、型付きスカラーフィールドを使用してください。

どちらのエンコーディングでも、対象フィールドと同じ値ドメインからメンバーセットを構築します。文字列 `"10086"` から Bloom フィルターを構築して `INT64` フィールドに適用しないでください。blob ヘッダーには挿入された値ドメインが記録されるため、ドメインが誤っている blob は、何も一致しない状態で黙って処理されるのではなく、パラメーターエラーとしてプロキシに拒否されます。構築済みの blob は、クエリごとに再構築せず、リクエスト間で再利用してください。

メンバー数が数千個以下のセットでは、通常の `IN` が最も単純な選択肢です。サーバーは **IN**、**Bloom**、**Roaring** の中から選択しません。エンコーディングの選択は呼び出し元の責任です。

エンコーディングを選択するには、次の手順に従います。

1. ワークロードが偽陽性を許容できるかを判断します。許容できない場合、**Bloom** は選択肢になりません。
2. 正確なメンバーシップが必要な場合は、符号付き整数フィールドで **Roaring** を使用します。高密度またはクラスター化された値は、最小の blob に圧縮されます。
3. サイズ上限を確認します。一様にランダムな 64 ビット値は、high-container の上限である 262,144 またはサイズ上限を超える場合があります。超える場合は、リクエスト上限に収まる従来の **IN** リストを使用します。
4. 整数以外のフィールドで正確なメンバーシップが必要な場合は、**IN** を使用します。これらのフィールドには、正確なメンバーシップエンコーディングがありません。

Membership Match は RESTful HTTP API では使用できません。HTTP の式テンプレートパラメーターは、bool、number、string、array の値のみを受け付けます。blob 用のバイナリ `bytes` 型はありません。メンバーシップ blob を渡すには、gRPC ベースの SDK を使用してください。

## SDK リクエストパターン\{#sdk-request-patterns}

以下のスニペットでは、メンバーシップ blob の構築と、フィルターテンプレートパラメーターとしての受け渡しに焦点を当てます。コレクションとフィールドがすでに存在してロード済みであり、SDK クライアントが接続され、クエリベクトル、メンバーリスト、その他の参照変数が定義されていることを前提としています。コレクションの設定とアプリケーション全体のスキャフォールディングは省略しています。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"NodeJS","value":"javascript"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, build_bloom_filter, build_roaring_bitmap

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT")
bloom_blob = build_bloom_filter(["creator-a", "creator-b"], fpr=0.005)
client.search(collection_name="posts", data=[query_vector], anns_field="embedding", limit=10,
              filter="membership_match(creator_id, {members}, type=bloom)",
              filter_params={"members": bloom_blob})

roaring_blob = build_roaring_bitmap([1001, 1002, 1003])
client.query(collection_name="docs", filter="membership_match(user_id, {members}, type=roaring)",
             filter_params={"members": roaring_blob}, output_fields=["user_id", "title"])
```

</TabItem>

<TabItem value='java'>

```java
byte[] bloomBlob = BloomFilterUtils.buildBloomFilter(userIds, BloomFilterUtils.DEFAULT_FPR);
QueryReq request = QueryReq.builder().collectionName("docs")
    .filter("membership_match(user_id, {members}, type=bloom)")
    .filterTemplateValues(Collections.singletonMap("members", bloomBlob)).build();
byte[] roaringBlob = RoaringBitmapUtils.buildRoaringBitmap(userIds);
```

</TabItem>

<TabItem value='go'>

```go
bloomBlob, err := milvusclient.NewBloomFilterBlob([]int64{1001, 1002}, fpr)
if err != nil { return err }
search := milvusclient.NewSearchOption("posts", topK, vectors).
    WithFilter("membership_match(creator_id, {members}, type=bloom)").
    WithTemplateParam("members", bloomBlob)

roaringBlob, err := milvusclient.NewRoaringBitmapBlob([]int64{1001, 1002})
if err != nil { return err }
query := milvusclient.NewQueryOption("docs").
    WithFilter("membership_match(user_id, {members}, type=roaring)").
    WithTemplateParam("members", roaringBlob)
```

</TabItem>

<TabItem value='javascript'>

```javascript
const bloomBlob = buildBloomFilter(userIds);
await client.query({ collection_name: 'docs',
  filter: 'membership_match(user_id, {members}, type=bloom)',
  exprValues: { members: bloomBlob } });
const roaringBlob = buildRoaringBitmap(integerIds);
```

</TabItem>

</Tabs>

## Roaring による削除\{#delete-with-roaring}

外部の整数 ID セットで選択されたエンティティを削除する場合は、正確な **Roaring** blob を使用します。削除を発行する前に、メンバーセットとコレクションのフィールド型を確認してください。Bloom は使用しないでください。近似メンバーシップは安全な削除述語ではなく、Bloom 形式は解析時に Delete 式で拒否されます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"NodeJS","value":"javascript"}]}>
<TabItem value='python'>

```python
roaring_blob = build_roaring_bitmap([1001, 1002, 1003])
client.delete(collection_name="docs", filter="membership_match(id, {members}, type=roaring)",
              filter_params={"members": roaring_blob})
```

</TabItem>

<TabItem value='java'>

```java
byte[] roaringBlob = RoaringBitmapUtils.buildRoaringBitmap(userIds);
DeleteReq request = DeleteReq.builder().collectionName("docs")
    .filter("membership_match(id, {members}, type=roaring)")
    .filterTemplateValues(Collections.singletonMap("members", roaringBlob)).build();
```

</TabItem>

<TabItem value='go'>

```go
roaringBlob, err := milvusclient.NewRoaringBitmapBlob([]int64{1001, 1002, 1003})
if err != nil { return err }
_, err = client.Delete(ctx, milvusclient.NewDeleteOption("docs").
    WithExpr("membership_match(id, {members}, type=roaring)").
    WithTemplateParam("members", roaringBlob))
```

</TabItem>

<TabItem value='javascript'>

```javascript
const roaringBlob = buildRoaringBitmap(integerIds);
await client.delete({ collection_name: 'docs',
  filter: 'membership_match(id, {members}, type=roaring)',
  exprValues: { members: roaringBlob } });
```

</TabItem>

</Tabs>

削除セマンティクスは、正確な三値マッチングに従います。

| フィールド値 | membership_match(...) | not membership_match(...) |
|-|-|-|
| NULL | 一致なし（NULL） | 一致なし（NULL） |
| メンバーセット内 | 一致 | 一致なし |
| セット外 | 一致なし | 一致 |

この表は行ごとに読みます。`membership_match` を使用した Delete はセット内のエンティティを削除し、`not membership_match` を使用した Delete はセット外のエンティティを削除します。NULL のエンティティは、どちらの極性でも残ります。

- フィールド値が NULL のエンティティは、どちらの極性でも削除されません。
- 空のビットマップは何も削除しません。`not membership_match(<field>, {<empty>}, type=roaring)` は、フィールド値が NULL でないすべてのエンティティを削除します。これは正確な補集合であり、設計上大きなセットになる場合があります。
- `not membership_match` は、NULL でないエンティティに対するメンバーセットの正確な補集合であり、近似ではありません。

生のスカラーデータなしでインデックスのみをロードした sealed セグメントでは、インデックスが対応している場合、評価は有界の逆引きを使用します。生のフィールドデータも条件を満たすインデックスも利用できない場合、リクエストはフィルタリングされていないエンティティを返すのではなく、`FieldNotLoaded` で失敗します。
