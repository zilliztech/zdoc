---
title: "runAnalyzer() | Java"
slug: /java/java/Vector-runAnalyzer
sidebar_label: "runAnalyzer()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会处理输入数据并生成分词输出。 | Java"
type: docx
token: ZtsPdcamWoCjzhxZMnDc3aIZnxc
sidebar_position: 10
keywords: 
  - Faiss
  - 视频搜索
  - AI 幻觉
  - AI Agent
  - zilliz
  - zilliz cloud
  - 云
  - runAnalyzer()
  - javaV230
displayed_sidebar: javaSidebar

---

# runAnalyzer()

此操作会处理输入数据并生成分词输出。

```java
public RunAnalyzerResp runAnalyzer(RunAnalyzerReq request)
```

## 请求语法\{#request-syntax}

```java
runAnalyzer(RunAnalyzerReq.builder()
    .texts(List<String> texts)
    .analyzerParams(Map<String, Object> analyzerParams)
    .withDetail(Boolean withDetail)
    .withHash(Boolean withHash)
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .fieldName(String fieldName)
    .analyzerNames(List<String> analyzerNames)
    .build()
);
```

**构建器方法：**

- `texts(List<String> texts)`

    要分析的文本字符串列表。

- `analyzerParams(Map<String, Object> analyzerParams)`

    Analyzer 参数映射。

- `withDetail(Boolean withDetail)`

    是否包含详细的 token 信息。

- `withHash(Boolean withHash)`

    是否在输出中包含哈希值。

- `databaseName(String databaseName)`

    Database 的名称。如果未指定，则默认为当前 Database。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `fieldName(String fieldName)`

    目标字段的名称。

- `analyzerNames(List<String> analyzerNames)`

    要使用的 Analyzer 名称列表。

**返回类型：**

*RunAnalyzerResp*

**返回：**

一个包含 Analyzer 输出的 **RunAnalyzerResp** 对象。

- `getResults()`（*List\<AnalyzerResult\>*）

    输入文本的分析结果。每个 **AnalyzerResult** 都具有以下 getter：

    - `getTokens()`（*List\<AnalyzerToken\>*）

        Analyzer 生成的 token。每个 **AnalyzerToken** 都具有以下 getter：

        - `getToken()`（*String*）

            token 文本。

        - `getStartOffset()`（*Long*）

            token 在输入文本中的起始偏移量。

        - `getEndOffset()`（*Long*）

            token 在输入文本中的结束偏移量。

        - `getPosition()`（*Long*）

            token 在 token 序列中的位置。

        - `getPositionLength()`（*Long*）

            token 跨越的位置数量。

        - `getHash()`（*Long*）

            token 的哈希值。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    在此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.vector.request.RunAnalyzerReq;
import io.milvus.v2.service.vector.response.RunAnalyzerResp;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Run analyzer
List<String> texts = new ArrayList<>();
texts.add("Analyzers (tokenizers) for multi languages");
texts.add("2.5 to take advantage of enhancements and fixes!");

Map<String, Object> analyzerParams = new HashMap<>();
analyzerParams.put("tokenizer", "standard");
analyzerParams.put("filter",
        Arrays.asList("lowercase",
                new HashMap<String, Object>() {{
                    put("type", "stop");
                    put("stop_words", Arrays.asList("to", "of", "for", "the"));
                }}));

RunAnalyzerResp resp = client.runAnalyzer(RunAnalyzerReq.builder()
        .texts(texts)
        .analyzerParams(analyzerParams)
        .withDetail(true)
        .withHash(true)
        .build());
```
