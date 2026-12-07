---
title: "Membership Match | BYOC"
slug: /membership-match
beta: PUBLIC
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コンパクトな Bloom フィルターまたは正確な Roaring ビットマップを使用して、大規模なメンバーセットに対してエンティティをフィルタリングします。構文、SDK リクエストパターン、削除セマンティクス、運用上の制限について説明します。 | BYOC"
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

Membership-match は、スカラーフィールドの値が呼び出し元から提供されたセットに属するかどうかを判定してエンティティをフィルタリングします。クライアントはコンパクトなバイナリのメンバーシップフィルター blob を構築し、式テンプレートの値として渡します。

これは大規模な `IN [...]` リストに代わるものです。`IN` フィルターはすべてのメンバーをリクエストにシリアル化するため、メンバーセットが十分に大きいと、プロキシの gRPC 受信上限を超える可能性があります。`membership_match` を使用すると、プロキシは blob を検証し、メンバーリストを再構築せずにクエリプランに埋め込みます。

![Membership Match のワークフロー：クライアントが再利用可能な blob を構築し、プロキシがそれを検証し、QueryNodes がそれを評価します。](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/5a9fedf816fa322ae154f07a5486825aa8661c6990848cbf7b86e81166d89806.jpg)

この図は、固定された役割分担を示しています。クライアントは blob を 1 回構築し、リクエスト間で再利用します。プロキシはエンベロープとサイズ制限を検証し、blob をそのままクエリプランに埋め込みます。QueryNodes は、生データまたはインデックスに対してプランを評価します。

この演算子には、正確性の保証が異なる 2 つのエンコード方式があります。

- **Bloom**（`type=bloom`）：近似メンバーシップです。偽陽性は発生する可能性がありますが、有効なフィルターで偽陰性は想定されません。一般的な用途は、まれな偽陽性が許容される大規模なオーディエンスフィルターまたは除外フィルターです。
- **Roaring**（`type=roaring`）：整数値に対する正確なメンバーシップです。一般的な用途は、ACL、テナントの可視性、コンプライアンスフィルター、ID セットによる削除操作です。

**Bloom** メンバーシップは、認可判定や破壊的な削除には使用しないでください。偽陽性が発生すると、意図したセットにないエンティティが公開されたり削除されたりする可能性があります。

### 運用チェックリスト\{#operational-checklist}

- 対象フィールドの型を確認し、同じ値ドメインから blob を構築してください。
- 偽陽性が許容される場合にのみ Bloom を選択してください。
- ACL、コンプライアンス、テナント分離、削除操作には Roaring を選択してください。
- 大規模な blob は 1 回構築して再利用し、リクエストごとに再構築しないでください。
- blob のサイズは、メンバー数ではなくシリアル化されたバイト数で見積もってください。
- バージョンが混在するクラスターでは、`membership_match` を有効にする前に、まずプロキシを対象としたローリングアップグレードを完了してください。
- 破壊的なワークフローを有効にする前に、非本番環境のコレクションで式をテストしてください。

## 式の構文\{#expression-syntax}

```text
membership_match(<field>, {<template>}, type=bloom)
membership_match(<field>, {<template>}, type=roaring)
membership_match(<field>, {<template>})
not membership_match(<field>, {<template>}, type=bloom)
```

2 番目の引数はテンプレートのプレースホルダーです。SDK は、クライアントが構築したフィルターブロブを含む protobuf の `bytes` としてプレースホルダーの値を提供します。本番環境の式では `type` を明示し、意図する正確性の契約がコードとログで確認できるようにしてください。

`type` 引数は省略可能です。すべての blob には自己記述的なマジックヘッダーがあり、Bloom は `MBF1`、Roaring は `MRB1` です。`type` を省略すると、サーバーはヘッダーを検査します。blob のヘッダーと競合する明示的な `type` はリクエストエラーとして拒否され、不明なヘッダーまたは切り詰められたヘッダーはフェイルクローズ状態になります。

## エンコード方式を選択する\{#choose-the-encoding}

偽陽性が許容される場合は Bloom を使用します。Bloom は符号付き整数フィールド (**INT8**/**16**/**32**/**64**), **VARCHAR** フィールド、および **JSON** パスを受け入れます。Bloom フィルターは正確な許可リストではありません。

`fpr`（偽陽性率）は、値が挿入されていないのに Bloom フィルターがその値をメンバーとして報告する確率です。`fpr=0.005` は、約 200 個の非メンバー値のうち 1 個が誤って存在すると報告されることを意味します。fpr を低くすると blob は大きくなります。

すべての一致が正確である必要がある場合は **Roaring** を使用します。**Roaring** は符号付き整数フィールドのみを受け入れます。メンバーはシリアル化前に **INT64** へ符号拡張されるため、INT8 の -1 と INT64 の -1 は同じメンバーです。UUID やその他の文字列フィールドには使用しないでください。

| 項目 | Bloom（type=bloom） | Roaring（type=roaring） |
|-|-|-|
| 精度 | 近似、偽陽性の可能性あり、偽陰性なし | 正確、偽陽性なし、偽陰性なし |
| フィールド | INT8/16/32/64, VARCHAR、JSON パス | 符号付き INT8/16/32/64 のみ |
| blob サイズ | メンバー数と FPR、FPR 0.005 でメンバーあたり約 11 ビット、2 のべき乗の本体 | 値の分布、高密度セットは大幅に小さいサイズに圧縮、ランダムな 64 ビット値は 262,144 の high-container 上限に到達 |
| 削除 | 解析時に拒否 | 許可 |
| 一般的な用途 | オーディエンスフィルターと除外フィルター | ACL、コンプライアンス、テナント分離、ID セットによる削除 |

**JSON** パスは行ごとに厳密に型付けされます。**JSON** 文字列は **VARCHAR** 値として、**JSON** 整数は **INT64** 値として検査されます。**JSON** の double 値は整数メンバーと一致しません。これは、5.0 が 5 と等しい正確な `IN` とは異なります。書き込み側が整数を浮動小数点でエンコードする場合は、書き込み時に正規化するか、型付きスカラーフィールドを使用してください。

どちらのエンコード方式でも、対象フィールドと同じ値ドメインからメンバーセットを構築してください。文字列 `"10086"` から Bloom フィルターを構築し、それを `INT64` フィールドに適用しないでください。blob のヘッダーには挿入された値ドメインが記録されます。誤ったドメインの blob は、何も一致しないまま処理されるのではなく、プロキシによってパラメーターエラーとして拒否されます。クエリごとに再構築するのではなく、構築済みの blob をリクエスト間で再利用してください。

メンバー数が数千以下のセットでは、単純な `IN` が引き続き最も簡単な選択肢です。サーバーは **IN**、**Bloom**、**Roaring** のいずれかを選択しません。エンコード方式の選択は呼び出し元の責任です。

エンコード方式を選択するには、次の点を確認してください。

1. ワークロードが偽陽性を許容できるかどうかを判断します。許容できない場合、**Bloom** は選択肢になりません。
2. 正確なメンバーシップには、符号付き整数フィールドで **Roaring** を使用します。高密度またはクラスター化された値は、最小の blob に圧縮されます。
3. サイズ制限を確認します。一様にランダムな 64 ビット値は、262,144 の high-container 上限またはサイズ制限を超える可能性があります。超える場合は、リクエスト制限に収まる従来の **IN** リストを使用します。
4. 整数以外のフィールドで正確なメンバーシップが必要な場合は、**IN** を使用します。これらのフィールドには、正確なメンバーシップのエンコード方式はありません。

Membership-match は RESTful HTTP API では使用できません。HTTP の式テンプレートパラメーターは bool、number、string、array の値のみを受け入れ、blob 用のバイナリ `bytes` 型はありません。メンバーシップ blob を渡すには、gRPC ベースの SDK を使用してください。

## SDK リクエストパターン\{#sdk-request-patterns}

以下のスニペットは、メンバーシップ blob を構築し、フィルターテンプレートパラメーターとして渡すことに焦点を当てています。コレクションとフィールドがすでに存在してロード済みであり、SDK クライアントが接続され、クエリベクトル、メンバーリスト、その他の参照変数が定義されていることを前提としています。コレクションのセットアップと、完全なアプリケーションのスキャフォールディングは省略されています。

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

## Roaring を使用した削除\{#delete-with-roaring}

外部の整数 ID セットで選択したエンティティを削除する場合は、正確な **Roaring** blob を使用します。削除を実行する前に、メンバーセットとコレクションのフィールド型を確認してください。Bloom は使用しないでください。近似メンバーシップは安全な削除述語ではなく、Bloom 形式は解析時に Delete 式で拒否されます。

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

削除のセマンティクスは、正確な三値一致に従います。

| フィールド値 | membership_match(...) | not membership_match(...) |
|-|-|-|
| NULL | 一致なし（NULL） | 一致なし（NULL） |
| メンバーセット内 | 一致 | 一致なし |
| セット外 | 一致なし | 一致 |

この表は行ごとに読みます。`membership_match` を指定した Delete は、セット内のエンティティを削除します。`not membership_match` を指定した Delete は、セット外のエンティティを削除します。NULL のエンティティは、どちらの極性でも残ります。

- NULL のフィールド値を持つエンティティは、どちらの極性でも削除されません。
- 空のビットマップは何も削除しません。`not membership_match(<field>, {<empty>}, type=roaring)` は、NULL 以外のフィールド値を持つすべてのエンティティを削除します。これは正確な補集合であり、設計上、大規模なセットになる可能性があります。
- `not membership_match` は、NULL 以外のエンティティに対するメンバーセットの正確な補集合であり、近似ではありません。

インデックスのみでロードされたシール済みセグメントでは、生のスカラーデータがない場合、インデックスが対応していれば、評価は制限付きの逆引きを使用します。生のフィールドデータも適切なインデックスも使用できない場合、リクエストはフィルターされていないエンティティを返すのではなく、`FieldNotLoaded` で失敗します。
