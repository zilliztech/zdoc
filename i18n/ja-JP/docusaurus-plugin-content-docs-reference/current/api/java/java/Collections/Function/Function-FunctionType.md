---
title: "FunctionType | Java"
slug: /java/java/Function-FunctionType
sidebar_label: "FunctionType"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "FunctionType のインスタンスは、サポートされているサーバー側の関数型の 1つを表し、名前または数値コードによる変換を提供します。 | Java"
type: docx
token: HShjdZsU3oknh2x1ezkcRqGqn6b
sidebar_position: 2
keywords: 
  - 動画の重複排除
  - 動画の類似検索
  - ベクトル検索
  - 音声の類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - FunctionType
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionType

サポートされているサーバー側の関数型を表し、名前または数値コードによる変換を提供します。

```java
public enum FunctionType
```

**定数：**

- **UNKNOWN (0)**

    不明またはサポートされていない関数型を表します。一致するものが見つからない場合、`fromName()` と `fromCode()` はこの値を返します。

- **BM25 (1)**

    BM25 の全文スコアリング関数を表します。

- **TEXTEMBEDDING (2)**

    テキスト埋め込み関数を表します。

- **RERANK (3)**

    再ランキング関数を表します。

- **MINHASH (4)**

    MinHash 関数を表します。

- **MOLFINGERPRINT (5)**

    分子フィンガープリント関数を表します。

**戻り値：**

*FunctionType*

サーバー側の関数型を表す列挙値です。

## 例\{#example}

```java
import io.milvus.common.clientenum.FunctionType;

FunctionType byName = FunctionType.fromName("BM25");
FunctionType byCode = FunctionType.fromCode(1);

int code = byName.getCode();
String name = byCode.getName();
```
