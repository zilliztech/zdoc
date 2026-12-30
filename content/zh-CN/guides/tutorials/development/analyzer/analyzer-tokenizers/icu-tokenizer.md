---
title: "ICU | Cloud"
slug: /icu-tokenizer
sidebar_label: "ICU"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ICU 分词器基于 Unicode 国际化组件（ICU）开源项目构建，该项目为软件国际化提供了关键工具。通过使用 ICU 的断词算法，分词器能够在世界上大多数语言中准确地将文本拆分为单词。 | Cloud"
type: origin
token: zh-icu-tokenizer
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/icu-tokenizer/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# ICU

ICU 分词器基于 [Unicode 国际化组件（ICU）](http://site.icu-project.org/)开源项目构建，该项目为软件国际化提供了关键工具。通过使用 ICU 的断词算法，分词器能够在世界上大多数语言中准确地将文本拆分为单词。

<Admonition type="info" title="说明">

ICU 分词器会在输出中将标点符号和空格保留为单独的 token。例如：
`"Привет! Как дела?"` 会被分割为 `["Привет", "!", " ", "Как", " ", "дела", "?"]`。
 如果希望移除这些单独的标点符号 token，可以使用 [removepunct](./remove-punct-filter) 过滤器。

</Admonition>

## 配置\{#configuration}

要使用 `icu` 分词器，请在 `analyzer_params` 中将 `tokenizer` 设置为 `icu`。 

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
analyzer_params = {
    "tokenizer": "icu",
}
```

</TabItem>

<TabItem value='java'>

```java
Map<String, Object> analyzerParams = new HashMap<>();
analyzerParams.put("tokenizer", "icu");
```

</TabItem>

<TabItem value='go'>

```go
analyzerParams = map[string]any{"tokenizer": "icu"}
```

</TabItem>

<TabItem value='rust'>

```rust
let analyzer_params = json!({ "tokenizer": "icu" });
```

</TabItem>

<TabItem value='c++'>

```c++
nlohmann::json analyzer_params = {
    {"tokenizer", "icu"}
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
const analyzer_params = {
    tokenizer: "icu",
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
Dictionary<string, object> analyzerParams = new()
{
    ["tokenizer"] = "icu"
};
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
analyzerParams='{
  "tokenizer": "icu"
}'
```

</TabItem>
</Tabs>

<NextChannel action="include">

`icu` 分词器在兼容 Milvus v3.0.x 的集群上通过 `tokenizer` 的对象形式接受可选参数。要使用这些参数，请将 `tokenizer` 设置为一个对象，并将 `type` 设置为 `icu`，然后添加下面列出的参数。

<table>
   <tr>
     <th><p>参数</p></th>
     <th><p>描述</p></th>
     <th><p>默认值</p></th>
   </tr>
   <tr>
     <td><p><code>position_mode</code></p></td>
     <td><p>如何计算 token 位置，这会影响短语匹配和邻近匹配。可选值：</p><ul><li><p><code>"char"</code>：位置按 Unicode 字符计数。每个 token 占据与其字符数相同数量的位置，分隔 token 占据它们在文本中覆盖的位置。</p></li><li><p><code>"token"</code>：位置按输出的 token 计数。每个 token（包括标点和空格等分隔 token）恰好占据一个位置。</p></li></ul><p>任何其他值都会导致 Schema 校验失败。</p></td>
     <td><p><code>"char"</code></p></td>
   </tr>
   <tr>
     <td><p><code>skip_none</code></p></td>
     <td><p>布尔标志。当 <code>true</code> 时，既不是字母、数字，也不是 emoji 的 Segment（空白字符和独立标点）会在过滤器运行之前被丢弃，并且不会在输出中占据任何位置。这是 <a href="./remove-punct-filter">removepunct</a> 过滤器的一种替代方案。</p></td>
     <td><p><code>false</code></p></td>
   </tr>
   <tr>
     <td><p><code>keep_types</code></p></td>
     <td><p>要保留的 token 类型的非空列表；所有其他类型的 Segment 都会被丢弃。可选值：<code>"letter"</code>、<code>"number"</code>、<code>"emoji"</code>、<code>"none"</code>。与 <code>skip_none</code> 不同，被 <code>keep_types</code> 移除的 token 仍然会占据各自的位置，因此保留下来的 token 会保持没有该过滤器时本应具有的相同位置。空列表或非字符串列表的值会导致 Schema 校验失败。</p></td>
     <td><p>未设置（保留所有类型）</p></td>
   </tr>
</table>

当 `position_mode` 设置为 `"char"`（默认值）时，token 位置是输入中的字符偏移量。对于 `"Привет! Как дела?"`，输出的 token 占据位置 `0`、`6`、`7`、`8`、`11`、`12` 和 `16`——每个 token 的起始字符偏移量。当 `position_mode` 设置为 `"token"` 时，相同的 token 占据连续位置 `0` 到 `6`。两种模式输出的 token 相同；只有位置不同。

以下示例组合了这些参数。它会丢弃分隔符并仅保留字母，并按 token 计数位置：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>

<TabItem value='python'>

```python
analyzer_params = {
    "tokenizer": {
        "type": "icu",
        "position_mode": "token",
        "skip_none": True,
        "keep_types": ["letter"],
    }
}
```

</TabItem>

<TabItem value='java'>

```java
Map<String, Object> analyzerParams = new HashMap<>();
analyzerParams.put("tokenizer", new HashMap<String, Object>() {{
  put("type", "icu");
  put("position_mode", "token");
  put("skip_none", true);
  put("keep_types", Collections.singletonList("letter"));
}});
```

</TabItem>

<TabItem value='go'>

```go
analyzerParams := map[string]any{
  "tokenizer": map[string]any{
    "type":          "icu",
    "position_mode": "token",
    "skip_none":     true,
    "keep_types":    []any{"letter"},
  },
}
```

</TabItem>

<TabItem value='rust'>

```rust
let analyzer_params = serde_json::json!({
    "tokenizer": {
        "type": "icu",
        "position_mode": "token",
        "skip_none": true,
        "keep_types": ["letter"]
    }
});
```

</TabItem>

<TabItem value='c++'>

```cpp
nlohmann::json analyzer_params = {
    {"tokenizer", {
        {"type", "icu"},
        {"position_mode", "token"},
        {"skip_none", true},
        {"keep_types", {"letter"}}
    }}
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
const analyzer_params = {
    tokenizer: {
        type: "icu",
        position_mode: "token",
        skip_none: true,
        keep_types: ["letter"],
    },
};
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
analyzerParams='{
  "tokenizer": {
    "type": "icu",
    "position_mode": "token",
    "skip_none": true,
    "keep_types": ["letter"]
  }
}'
```

</TabItem>

</Tabs>

对于输入 `"hello, 123 world!"`，此配置会在位置 `0` 输出 `hello`，并在位置 `2` 输出 `world`：`skip_none` 会移除逗号和空格且不占据位置，而 `123` 会被 `keep_types` 排除，但仍会占据位置 `1`。

`icu` 分词器会将首字符具有 Unicode `Emoji` 或 `Extended_Pictographic` 属性的 Segment 分类为 `emoji` token，包括旗帜序列、键帽，以及由变体选择符和零宽连接符连接的多码点序列。有歧义的基字符——数字 `0`-`9`、`#`、`*`，以及字符 `©`、`®`、`™`、`〰`、`〽`——会被计为 `emoji`，但前提是后面跟有变体选择符（`U+FE0F`）或键帽（`U+20E3`）；否则它们会按照其常规单词类型进行分类，例如数字会被分类为 `number`。使用 `keep_types` 可以独立于字母和数字保留或移除 `emoji`。

</NextChannel>

ICU 分词器可以与一个或多个过滤器配合使用。例如，以下代码定义了一个使用 `icu` 分词器和 `removepunct` 过滤器的 Analyzer：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
analyzer_params = {
    "tokenizer": "icu",
    "filter": ["removepunct"]
}
```

</TabItem>

<TabItem value='java'>

```java
Map<String, Object> analyzerParams = new HashMap<>();
analyzerParams.put("tokenizer", "icu");
analyzerParams.put("filter", Collections.singletonList("removepunct"));
```

</TabItem>

<TabItem value='go'>

```go
analyzerParams = map[string]any{"tokenizer": "icu", "filter": []string{"removepunct"}}
```

</TabItem>

<TabItem value='rust'>

```rust
let analyzer_params = json!({
    "tokenizer": "icu",
    "filter": ["removepunct"]
});
```

</TabItem>

<TabItem value='c++'>

```c++
nlohmann::json analyzer_params = {
    {"tokenizer", "icu"},
    {"filter", {"removepunct"}}
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
const analyzer_params = {
    tokenizer: "icu",
    filter: ["removepunct"],
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
Dictionary<string, object> analyzerParams = new()
{
    ["tokenizer"] = "icu",
    ["filter"] = new List<object> { "removepunct" }
};
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
analyzerParams='{
  "tokenizer": "icu",
  "filter": ["removepunct"]
}'
```

</TabItem>
</Tabs>

定义 `analyzer_params` 后，您可以在定义 Collection Schema 时将其应用于 VARCHAR 字段。这使得 Zilliz Cloud 能够使用指定的分析器处理该字段中的文本，以实现高效的分词和过滤。更多信息，请参阅[使用示例](./analyzer-overview)。  

## 使用示例\{#examples}

在完成 Analyzer 配置后，您可以使用 `run_analyzer` 方法来验证分词效果是否符合预期。

### Analyzer 配置\{#analyzer-configuration}

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
analyzer_params = {
    "tokenizer": "icu",
}
```

</TabItem>

<TabItem value='java'>

```java
Map<String, Object> analyzerParams = new HashMap<>();
analyzerParams.put("tokenizer", "icu");
```

</TabItem>

<TabItem value='go'>

```go
analyzerParams = map[string]any{"tokenizer": "icu"}
```

</TabItem>

<TabItem value='rust'>

```rust
let analyzer_params = json!({ "tokenizer": "icu" });
```

</TabItem>

<TabItem value='c++'>

```c++
nlohmann::json analyzer_params = {
    {"tokenizer", "icu"}
};
```

</TabItem>

<TabItem value='javascript'>

```javascript
const analyzer_params = {
    tokenizer: "icu",
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
Dictionary<string, object> analyzerParams = new()
{
    ["tokenizer"] = "icu"
};
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
analyzerParams='{
  "tokenizer": "icu"
}'
```

</TabItem>
</Tabs>

### 使用 run_analyzer 验证效果\{#verification-using-run_analyzer}

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import (
    MilvusClient,
)

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Sample text to analyze
sample_text = "Привет! Как дела?"

# Run the icu analyzer with the defined configuration
result = client.run_analyzer(sample_text, analyzer_params)
print("ICU analyzer output:", result)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.vector.request.RunAnalyzerReq;
import io.milvus.v2.service.vector.response.RunAnalyzerResp;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

ConnectConfig config = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();
MilvusClientV2 client = new MilvusClientV2(config);

List<String> texts = new ArrayList<>();
texts.add("Привет! Как дела?");

RunAnalyzerResp resp = client.runAnalyzer(RunAnalyzerReq.builder()
        .texts(texts)
        .analyzerParams(analyzerParams)
        .build());
List<RunAnalyzerResp.AnalyzerResult> results = resp.getResults();
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"

    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

texts := []string{"Привет! Как дела?"}
option := milvusclient.NewRunAnalyzerOption(texts...).
    WithAnalyzerParams(analyzerParams)

result, err := client.RunAnalyzer(ctx, option)
if err != nil {
    fmt.Println(err.Error())
    // handle error
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;
use serde_json::json;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

let analyzer_params = json!({ "tokenizer": "icu" });
let result = client
    .run_analyzer(
        RunAnalyzerRequest::builder()
            .texts(vec!["Привет! Как дела?"])
            .analyzer_params(analyzer_params)
            .build()?,
    )
    .await?;

println!("ICU analyzer output: {:?}", result.results());
```

</TabItem>

<TabItem value='c++'>

```c++
#include "milvus/MilvusClientV2.h"

auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

std::string text = "Привет! Как дела?";
auto request = milvus::RunAnalyzerRequest()
                       .AddText(text)
                       .WithAnalyzerParams(analyzer_params);

milvus::RunAnalyzerResponse response;
status = client->RunAnalyzer(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
  address: 'YOUR_CLUSTER_ENDPOINT',
  token: 'YOUR_CLUSTER_TOKEN'
});

const sample_text = "Привет! Как дела?";

// Run the icu analyzer with the defined configuration
const result = await client.runAnalyzer({
    text: sample_text,
    analyzer_params,
});
console.log("ICU analyzer output:", result);
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Utility;
using Milvus.Client.V2.Responses.Utility;
using Milvus.Client.V2.Types;
using System.Collections.Generic;

MilvusClientV2 client = new(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT",
    Username = "root",
    Password = "Milvus"
});

// Sample text to analyze
string sampleText = "Привет! Как дела?";

// Run the icu analyzer with the defined configuration
RunAnalyzerResp result = await client.RunAnalyzerAsync(new RunAnalyzerReq
{
    AnalyzerParams = analyzerParams,
    Texts = [sampleText]
});

foreach (AnalyzerResult r in result.Results)
{
    foreach (AnalyzerToken t in r.Tokens)
    {
        Console.WriteLine($"ICU analyzer output: {t.Token}");
    }
}
```

</TabItem>

<TabItem value='bash'>

```bash
# restful
curl --request POST \
     --url "YOUR_CLUSTER_ENDPOINT/v2/vectordb/common/run_analyzer" \
     --header "Authorization: Bearer YOUR_CLUSTER_TOKEN" \
     --header "Content-Type: application/json" \
     -d '{
        "text": ["Привет! Как дела?"],
        "analyzerParams": "{\"tokenizer\": \"icu\"}"
     }'
```

</TabItem>
</Tabs>

### 预期输出\{#expected-output}

```plaintext
['Привет', '!', ' ', 'Как', ' ', 'дела', '?']
```

