---
title: "FunctionScore | Go"
slug: /go/go/Collection-FunctionScore
sidebar_label: "FunctionScore"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "FunctionScore 实例对搜索时使用的 FunctionScore 消息进行建模，该消息包含一组评分函数（例如 boost ranker）以及 `boostmode` 和 `functionmode` 等评分选项参数。通过 `WithFunctionScore()` 将其传递给搜索选项。 | Go"
type: docx
token: XNZ5dgPuHo1PD8xMlAycMzjxnrc
sidebar_position: 30
keywords: 
  - 语义搜索
  - 异常检测
  - 句子变换器
  - 推荐系统
  - Zilliz
  - Zilliz Cloud
  - 云
  - FunctionScore
  - gov230
displayed_sidebar: goSidebar

---

# FunctionScore

对搜索时使用的 FunctionScore 消息进行建模：一组评分函数（例如 boost ranker），以及 `boost_mode` 和 `function_mode` 等评分选项参数。通过 `WithFunctionScore()` 将其传递给搜索选项。

```go
type FunctionScore struct {
    Functions []*Function
    Params    map[string]string
}
```

**构造函数：**

- `NewFunctionScore()`

    创建一个空的 FunctionScore。

**构建器方法：**

- `AddFunction(f *[Function](Function.md)) *FunctionScore`

    向评分对象追加一个评分函数。

- `WithParam(key string, value any) *FunctionScore`

    设置评分选项参数的键值对，并将该值转换为其字符串表示形式。

**方法：**

- `Clone() *FunctionScore`

    返回评分的深拷贝：函数和参数均会被复制，因此返回的评分不会与源评分共享可变状态。

- `ProtoMessage() *schemapb.FunctionScore`

    返回对应的 protobuf FunctionScore 消息。

- `ReadProto(p *schemapb.FunctionScore) *FunctionScore`

    将 protobuf FunctionScore 解析到该结构体中。

## 示例\{#example}

演示 FunctionScore 的用法。

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

score := entity.NewFunctionScore().
	AddFunction(entity.NewFunction().
		WithName("title_boost").
		WithType(entity.FunctionTypeRerank).
		WithParam("reranker", "boost").
		WithParam("weight", "2.0")).
	WithParam("boost_mode", "sum")

_, err = cli.Search(ctx, milvusclient.NewSearchOption("quick_setup", 5, []entity.Vector{entity.Text("hello")}).
	WithFunctionScore(score))
if err != nil {
	// handle error
}
```
