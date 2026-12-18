---
title: "FunctionParamValue | Java"
slug: /java/java/FunctionChain-FunctionParamValue
sidebar_label: "FunctionParamValue"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "FunctionParamValue インスタンスは、関数チェーン式および操作パラメーターに使用される型付き値です。 | Java"
type: docx
token: HYTwdAVAEo85oqxQPI4ctxErnDh
sidebar_position: 6
keywords: 
  - 動画類似検索
  - ベクトル検索
  - 音声類似検索
  - エラスティックベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - FunctionParamValue
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionParamValue

関数チェーン式および操作パラメーターに使用される型付き値です。

```java
io.milvus.v2.service.vector.request.FunctionParamValue
```

## メソッド\{#methods}

- `static FunctionParamValue of(boolean value)`

    ブール値のパラメーター値を作成します。

- `static FunctionParamValue of(long value)`

    整数のパラメーター値を作成します。

- `static FunctionParamValue of(double value)`

    浮動小数点数のパラメーター値を作成します。

- `static FunctionParamValue of(String value)`

    文字列のパラメーター値を作成します。

- `static FunctionParamValue of(byte[] value)`

    バイト配列からバイナリのパラメーター値を作成します。

- `static FunctionParamValue of(ByteString value)`

    protobuf の `ByteString` からバイナリのパラメーター値を作成します。

- `static FunctionParamValue ofArray(List<FunctionParamValue> values)`

    型付き値のリストから配列のパラメーター値を作成します。

- `static FunctionParamValue ofObject(Map<String, FunctionParamValue> fields)`

    フィールド値のマップからオブジェクトのパラメーター値を作成します。

- `static FunctionParamValue from(Object value)`

    Java オブジェクトから型を推論してパラメーター値を作成します。

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.FunctionChainArg;
import io.milvus.v2.service.vector.request.FunctionChainExpr;
import io.milvus.v2.service.vector.request.FunctionParamValue;
import java.util.Arrays;

// Build a FunctionChainExpr with literal parameter values
FunctionChainExpr expr = FunctionChainExpr.builder()
        .name("num_combine")
        .arg(FunctionChainArg.col("$score"))
        .param("weights", Arrays.asList(FunctionParamValue.of(0.7), FunctionParamValue.of(0.3)))
        .build();
```

{/* category: Vector; action: CREATE; addedSince: v3.0.x */}
