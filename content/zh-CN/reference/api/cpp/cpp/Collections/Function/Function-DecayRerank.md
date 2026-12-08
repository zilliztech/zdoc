---
title: "DecayRerank | C++"
slug: /cpp/cpp/Function-DecayRerank
sidebar_label: "DecayRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "用于单次 `Search` 的衰减重排器。使用衰减曲线降低字段值远离原点的 Entity 的分数。 | C++"
type: origin
token: shared-Function-DecayRerank
displayed_sidebar: cppSidebar

---

# DecayRerank

用于单次 `Search` 的衰减重排器。使用衰减曲线降低字段值远离原点的 Entity 的分数。

```cpp
explicit DecayRerank(std::string name);
```

**方法：**

- `void SetFunction(const std::string& name)`

    衰减曲线类型：`"gauss"`、`"exp"` 或 `"linear"`。

- `template<typename T> void SetOrigin(T val)`

    用于计算衰减的参考点。适用于 INT8/INT16/INT32/INT64/FLOAT/DOUBLE 字段。

- `template<typename T> void SetOffset(T val)`

    原点周围无衰减区域的半宽，在该区域内各项会保留完整分数。

- `template<typename T> void SetScale(T val)`

    分数等于衰减值时距原点的距离。

- `void SetDecay(float val)`

    在缩放距离处的分数值（例如，`0.5` 表示原始分数的一半）。

## 示例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
#include <iostream>
using namespace milvus;

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

// Build a FunctionScore that decays rows far from the origin
auto decay = DecayRerank("my_decay");
decay.SetFunction("gauss");
decay.SetOrigin(50.0);
decay.SetScale(5.0);
auto score = FunctionScore().AddFunction(std::make_shared<DecayRerank>(decay));

SearchResponse response;
auto status = client->Search(
    SearchRequest()
        .WithCollectionName("my_collection")
        .WithAnnsField("vector")
        .AddFloatVector({0.1f, 0.2f, 0.3f})
        .WithRerank(std::make_shared<FunctionScore>(score))
        .WithLimit(1),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
