---
title: "RunAnalyzer() | Go"
slug: /go/go/Vector-RunAnalyzer
sidebar_label: "RunAnalyzer()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作对输入文本运行文本 Analyzer，并返回分词后的输出。 | Go"
type: docx
token: FMtsdyToloE8zxx6CR2cSycTndd
sidebar_position: 16
keywords: 
  - Zilliz
  - Milvus 向量 Database
  - Milvus Database
  - Milvus 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - RunAnalyzer
  - gov230
displayed_sidebar: goSidebar

---

# RunAnalyzer()

此操作对输入文本运行文本 Analyzer，并返回分词后的输出。

```go
func (c *Client) RunAnalyzer(ctx context.Context, option RunAnalyzerOption, callOptions ...grpc.CallOption) ([]*entity.AnalyzerResult, error)
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewRunAnalyzerOption(text).
    WithAnalyzerParamsStr(params).
    WithAnalyzerParams(params).
    WithDetail().
    WithHash().
    WithField(collectionName, fieldName).
    WithAnalyzerName(names)

result, err := client.RunAnalyzer(ctx, option)
```

**参数：**

- **text** (*...string*)

    文本。

**构建器方法：**

- `WithAnalyzerParamsStr(params string)`

    设置该操作的 Analyzer 参数字符串。

- `WithAnalyzerParams(params map[string]any)`

    设置该操作的 Analyzer 参数。

- `WithDetail()`

    设置该操作的详情。

- `WithHash()`

    设置该操作的哈希。

- `WithField(collectionName, fieldName string)`

    设置该操作的字段。

- `WithAnalyzerName(names ...string)`

    设置该操作的 Analyzer 名称。

**返回类型：**

*[]*Entity.AnalyzerResult, error*

**返回：**

表示文本 Analyzer 的分词输出，由 RunAnalyzer 返回。每个结果包含由一段输入文本生成的 Token。

```go
type AnalyzerResult struct {
    Tokens []*Token
}
```

**参数：**

- **Tokens** (*[]*Token*)

    由 Analyzer 生成的 Token 列表。

**Token 字段：**

`Token` 类型表示由 Analyzer 生成的单个 Token。

```go
type Token struct {
    Text           string
    StartOffset    int64
    EndOffset      int64
    Position       int64
    PositionLength int64
    Hash           uint32
}
```

**参数：**

- **Text** (*string*)

    Token 的文本。

- **StartOffset** (*int64*)

    Token 在输入文本中的起始偏移量。

- **EndOffset** (*int64*)

    Token 在输入文本中的结束偏移量。

- **Position** (*int64*)

    Token 的位置。

- **PositionLength** (*int64*)

    Token 位置的长度。

- **Hash** (*uint32*)

    Token 的哈希。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。

## 示例\{#example}

```go
import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"
collectionName := "test_run_analyzer"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	log.Fatal("failed to connect to milvus server: ", err.Error())
}
defer cli.Close(ctx)

schema := entity.NewSchema().
	WithField(entity.NewField().WithName("pk").WithIsPrimaryKey(true).WithIsAutoID(true).WithDataType(entity.FieldTypeInt64)).
	WithField(entity.NewField().WithName("text").WithDataType(entity.FieldTypeVarChar).WithMaxLength(255).WithEnableAnalyzer(true).WithAnalyzerParams(map[string]any{"tokenizer": "standard"})).
	WithField(entity.NewField().WithName("sparse").WithDataType(entity.FieldTypeSparseVector)).
	WithFunction(entity.NewFunction().WithInputFields("text").WithOutputFields("sparse").WithType(entity.FunctionTypeBM25).WithName("bm25")).
	WithAutoID(true)

err = cli.CreateCollection(ctx, milvusclient.NewCreateCollectionOption(collectionName, schema))
if err != nil {
	log.Fatal("failed to connect to create test collection: ", err.Error())
}

cli.CreateIndex(ctx, milvusclient.NewCreateIndexOption(collectionName, "sparse", index.NewAutoIndex(entity.BM25)).WithIndexName("bm25"))
cli.LoadCollection(ctx, milvusclient.NewLoadCollectionOption(collectionName))

// Run analyzer with loaded collection field (Must be bm25 function input)
result, err := cli.RunAnalyzer(ctx, milvusclient.NewRunAnalyzerOption("test milvus").WithField(collectionName, "text"))
if err != nil {
	log.Fatal("failed to run analyzer with loaded collection field: ", err)
}

println("Run analyzer result with loaded collection field")
for _, token := range result[0].Tokens {
	println(token.Text)
}

params := map[string]any{
	"tokenizer": "standard",
	"filter": []any{map[string]any{
		"type":       "stop",
		"stop_words": []string{"test"}, // remove word "test"
	}},
}
// Run analyzer with new analyzer params
result, err = cli.RunAnalyzer(ctx, milvusclient.NewRunAnalyzerOption("test milvus").WithAnalyzerParams(params))
if err != nil {
	log.Fatal("failed to run analyzer with new analyzer params: ", err)
}

println("Run analyzer with new analyzer params")
for _, token := range result[0].Tokens {
	println(token.Text)
}
```
