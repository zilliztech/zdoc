---
title: "FunctionChain | Node.js"
slug: /node/node/Vector-FunctionChain
sidebar_label: "FunctionChain"
beta: FALSE
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Milvus の実行ステージ向けに、順序付けられた一連の操作を構築します。関数チェーンは、function_chains を介して search()、query()、hybridSearch() に渡され、サーバー側で候補を処理します（たとえば、並べ替え、マージ、リランクモデルによるスコアリング）。 | Node.js"
type: origin
token: shared-Vector-FunctionChain
sidebar_position: 1
keywords: 
  - FunctionChain
  - 関数チェーン
  - FunctionChainStage
  - リランク
  - ハイブリッド検索
  - col
  - fn
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - nodejs30
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: nodeSidebar

---

# FunctionChain

Milvus の実行ステージ向けに、順序付けられた一連の操作を構築します。関数チェーンは、`function_chains` パラメーターを介して `search()`、`query()`、`hybridSearch()` に渡され、サーバー側で候補を処理します（たとえば、並べ替え、マージ、リランクモデルによるスコアリング）。

```typescript
export class FunctionChain {
  constructor(
    stage: FunctionChainStage,
    options?: { name?: string; outputColumns?: readonly string[] }
  )
}
```

**パラメーター:**

- **stage** (*[FunctionChainStage](#functionchainstage)*) -

    **[必須]**

    Milvus がチェーンを実行するステージです。

- **options** (*\{ name?: string, outputColumns?: readonly string[] }*) -

    任意のチェーン名、および名前付き **QUERY_SCAN** チェーンの場合に返す出力カラムです。

**メソッド:**

- `map(output: string, expr: FunctionChainExpr): this` -

    式の結果を一時カラムまたはシステムカラムに書き込みます。

- `sort(by: string | ColumnRef, options?: { desc?: boolean, tieBreakCol?: string | ColumnRef }): this` -

    カラムで並べ替えます。必要に応じて 2 番目のカラムを使用して同順位を解決します。デフォルトは降順です。

- `limit(limit: number, offset?: number): this` -

    結果のページを保持します。`limit` は正の安全な整数、`offset` は負でない安全な整数である必要があります。

- `merge(strategy: 'rrf' | 'weighted' | 'max' | 'sum' | 'avg', options?: { weights?: number[], normScore?: boolean, k?: number }): this` -

    指定された融合戦略を使用して、ハイブリッド検索の候補リストをマージします。

- `toProto(): FunctionChainSpec` -

    関数チェーンの protobuf 形式のオブジェクトを返します。

## col()\{#col}

関数チェーンの式で使用するために、コレクションフィールド、一時カラム、またはシステムカラムを参照します。

```typescript
col(name: string): ColumnRef
```

## fn\{#fn}

`FunctionChain.map()` で使用する式ヘルパーです。

- `numCombine(columns, options?): FunctionChainExpr` -

    2 つ以上の数値カラムを結合します。オプションでは、`mode`（`multiply`、`sum`、`max`、`min`、`avg`、`weighted` のいずれか）と `weights` を指定できます。

- `decay(column, options): FunctionChainExpr` -

    `gauss`、`exp`、または `linear` 減衰関数を使用して、原点からの距離に基づくスコアを計算します。

- `roundDecimal(column, { decimal }): FunctionChainExpr` -

    数値カラムを固定精度に丸めます。`decimal` は `[0, 6]` の整数である必要があります。

- `rerankModel(column, options): FunctionChainExpr` -

    設定済みのリランクプロバイダーを使用して、テキストカラムをスコアリングします。

- `xgboost(features, { modelResource, output? }): FunctionChainExpr` -

    登録済みの UBJ XGBoost モデルを使用して、数値特徴量をスコアリングします。`output` は `default` または `raw` です。

## FunctionChainStage\{#functionchainstage}

関数チェーンの実行ステージを定義します。

```typescript
export enum FunctionChainStage {
  UNSPECIFIED = 0,
  INGESTION = 1,
  PRE_PROCESS = 2,
  L0_RERANK = 3,
  L1_RERANK = 4,
  L2_RERANK = 5,
  POST_PROCESS = 6,
  QUERY_SCAN = 7,
}
```

**定数:**

- **UNSPECIFIED** (0) -

    未指定のステージです。

- **INGESTION** (1) -

    インジェストステージです。

- **PRE_PROCESS** (2) -

    前処理ステージです。

- **L0_RERANK** (3) -

    L0 リランクステージです。

- **L1_RERANK** (4) -

    L1 リランクステージです。

- **L2_RERANK** (5) -

    L2 リランクステージです。

- **POST_PROCESS** (6) -

    後処理ステージです。

- **QUERY_SCAN** (7) -

    `query()` で使用されるクエリスキャンステージです。

## FunctionChains\{#functionchains}

単一の関数チェーンビルダーまたはスペック、あるいはそのいずれかの順序付き配列です。

```typescript
export type FunctionChains =
  | FunctionChain
  | FunctionChainSpec
  | readonly (FunctionChain | FunctionChainSpec)[];
```

## 例\{#example}

```javascript
import {
    MilvusClient,
    FunctionChain,
    FunctionChainStage,
    col,
    fn,
} from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const chain = new FunctionChain(FunctionChainStage.QUERY_SCAN, {
    name: 'sort_by_price',
})
    .map('price_rounded', fn.roundDecimal(col('price'), { decimal: 2 }))
    .sort('price_rounded', { desc: false });

const res = await client.search({
    collection_name: 'my_collection',
    vector: [1, 2, 3, 4],
    limit: 5,
    function_chains: chain,
});
```
