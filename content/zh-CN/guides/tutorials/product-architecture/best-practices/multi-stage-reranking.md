---
title: "多级重排 | Cloud"
slug: /multi-stage-reranking
sidebar_label: "多级重排"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "向量搜索根据向量相似度对候选结果进行排序。应用也可能需要考虑其他因素，例如热度或时效性。多级重排允许你在搜索过程中的不同位置，分别在候选结果合并之前和之后应用不同的排序逻辑。 | Cloud"
type: origin
token: zh-multi-stage-reranking
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/multi-stage-reranking/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';

# 多级重排

向量搜索根据向量相似度对候选结果进行排序。应用也可能需要考虑其他因素，例如热度或时效性。多级重排允许你在搜索过程中的不同位置，分别在候选结果合并之前和之后应用不同的排序逻辑。

在 Zilliz Cloud 中，你可以使用 Function Chain 配置这些逻辑。对于普通向量搜索，单个请求在 L0、L1 和 L2 各阶段最多可配置一个 Function Chain。本文将介绍各个阶段，并通过一个新闻搜索示例展示如何使用这三个阶段。

## 多级重排的工作原理\{#how-multi-stage-reranking-works}

Zilliz Cloud 将 Collection 中的数据划分为多个 Segment，并在 Query Node 上搜索这些数据。每个 Query Node 会合并其各个 Segment 的结果；随后，Zilliz Cloud 合并参与搜索的各个 Query Node 的结果。重排阶段在此过程的不同位置执行：

| 阶段 | 执行时机 | 处理的候选结果 |
| --- | --- | --- |
| `L0_RERANK` | 在每个 Query Node 上，在其 Segment 结果合并之前执行。 | 每次处理一个 Segment 的结果。 |
| `L1_RERANK` | 在每个 Query Node 上，在其 Segment 结果合并之后执行。 | 该 Query Node 局部合并后保留的候选结果。 |
| `L2_RERANK` | 在 Proxy 上，在分布式结果合并之后执行。 | 全局合并后到达 L2 的候选结果。 |

下图展示了 Zilliz Cloud 如何在搜索过程中分别在 Segment、Query Node 和全局层面应用重排。

![多级重排流程](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/.png "多级重排流程")

例如，在新闻搜索中，你可以在 L0 结合相似度和热度，在 L1 加入时效性，再在 L2 对全局结果排序。每个阶段分别使用一个 Function Chain。下文示例将采用这一流程。

<Admonition type="info" title="说明">

后续阶段无法找回在之前的检索、合并或 limit 操作中被丢弃的候选结果。L2 模型只能评估到达 L2 的候选结果。

</Admonition>

## Function Chain 操作\{#function-chain-operations}

要实现多级重排，请为需要使用的每个重排阶段通过 Function Chain 定义处理逻辑。每个 Function Chain 包含一组按顺序执行的操作，用于处理候选结果或其值。你可以在同一搜索请求的不同阶段配置不同的操作。

<table>
   <tr>
     <th><p>操作</p></th>
     <th><p>说明</p></th>
     <th><p>示例</p></th>
     <th><p>可用阶段与建议</p></th>
   </tr>
   <tr>
     <td><p><code>map</code></p></td>
     <td><p>使用表达式为每个候选结果计算一个值，并将结果写入输出列。</p><p>表达式包括：</p><ul><li><p>num_combine：组合数值</p></li><li><p>decay：计算衰减得分</p></li><li><p>round_decimal：对数值进行四舍五入</p></li><li><p>rerank_model：使用模型为文本打分（仅限 L2）</p></li><li><p>xgboost：使用 XGBoost 模型为特征打分。</p></li></ul></td>
     <td><p>使用 num_combine 组合当前得分和热度，然后将结果写入 &#36;score。</p></td>
     <td><p>L0、L1 或 L2。表达式的可用性取决于阶段；例如 rerank_model 仅支持 L2。</p><p>使用 L0 让某个信号影响早期候选结果的选择；使用 L1 在 Query Node 合并 Segment 结果后进行处理；或使用 L2 在分布式结果合并后进行处理。</p></td>
   </tr>
   <tr>
     <td><p><code>sort</code></p></td>
     <td><p>按指定列对候选结果排序。</p></td>
     <td><p>按 &#36;score 对候选结果降序排序。</p></td>
     <td><p>L1 或 L2。</p><p>使用 L2 对全局合并的候选结果排序。在 L1，sort 后可接 limit 来选择局部候选结果。L1 Function Chain 执行后，结果会按 &#36;score 降序和 &#36;id 升序排列以进行合并，因此单独按其他列执行 sort 不能决定最终结果顺序。</p></td>
   </tr>
   <tr>
     <td><p><code>limit</code></p></td>
     <td><p>保留指定数量的候选结果，也可指定偏移量跳过部分结果。</p></td>
     <td><p>排序后保留前 10 条候选结果。</p></td>
     <td><p>L1 或 L2。</p><p>使用 L2 截取全局结果集。L1 在每个 Query Node 上分别限制候选结果数量；设置过低可能降低召回率。</p></td>
   </tr>
   <tr>
     <td><p><code>merge</code></p></td>
     <td><p>合并 Hybrid Search 中多个搜索请求的结果。</p></td>
     <td><p>使用 RRF 合并稠密向量和稀疏向量搜索结果。</p></td>
     <td><p>Hybrid Search 的顶层 L2 Function Chain。</p><p>必须是该 Function Chain 的第一个操作；普通单向量搜索不使用此操作。</p></td>
   </tr>
</table>

## 示例：重排新闻文章\{#example-rerank-news-articles}

本示例使用 Function Chain 为新闻搜索应用实现多级重排，并在每个阶段配置一个 Function Chain：

- L0 结合 ANN 得分和热度。

- L1 将时效性纳入上述得分。

- L2 对全局合并后的候选结果排序并限制返回数量。

### 开始之前\{#before-you-start}

使用此功能前，请确保你的 Zilliz Cloud 集群已升级至 Milvus 3.0.x 版本（Public Preview）。

### 创建 Collection\{#create-a-collection}

创建一个名为 articles 的 Collection，包含 VARCHAR 类型的主键、标题、二维向量字段，以及数值类型的热度和时效性字段。使用内积（IP）度量为向量字段创建索引。

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT")

schema = client.create_schema(auto_id=False, enable_dynamic_field=False)
schema.add_field(field_name="id", datatype=DataType.VARCHAR, is_primary=True, max_length=10)
schema.add_field(field_name="title", datatype=DataType.VARCHAR, max_length=200)
schema.add_field(field_name="embedding", datatype=DataType.FLOAT_VECTOR, dim=2)
schema.add_field(field_name="popularity", datatype=DataType.FLOAT)
schema.add_field(field_name="freshness", datatype=DataType.FLOAT)

index_params = client.prepare_index_params()
index_params.add_index(field_name="embedding", index_type="FLAT", metric_type="IP")

client.create_collection(
    collection_name="articles", schema=schema, index_params=index_params,
)
```

### 插入示例数据\{#insert-sample-data}

插入 15 篇新闻文章。每条记录包含标题、二维 embedding、热度得分和时效性得分。下表展示了本示例使用的数据。

| id | title | embedding | popularity | freshness |
| --- | --- | --- | --- | --- |
| A | Solar power storage | [1.80, 3.60] | 0.20 | 0.20 |
| B | Renewable energy breakthroughs | [1.60, 3.20] | 0.80 | 0.90 |
| C | Wind energy investment | [1.40, 2.80] | 0.90 | 0.30 |
| D | Battery technology update | [1.70, 3.40] | 0.40 | 0.70 |
| E | Clean energy policy | [1.30, 2.60] | 0.95 | 0.85 |
| F | Solar farms expand | [1.50, 3.00] | 0.30 | 0.60 |
| G | Grid storage research | [1.20, 2.40] | 0.70 | 0.95 |
| H | Energy market outlook | [1.90, 3.80] | 0.10 | 0.40 |
| I | Wind turbine innovation | [1.10, 2.20] | 0.85 | 0.65 |
| J | Hydrogen energy advances | [1.44, 2.88] | 0.60 | 0.75 |
| K | New solar battery | [1.76, 3.52] | 0.90 | 0.90 |
| L | Offshore wind project | [1.64, 3.28] | 0.50 | 0.40 |
| M | Energy storage funding | [1.36, 2.72] | 0.65 | 0.55 |
| N | Coal plant retirement | [1.00, 2.00] | 0.20 | 0.10 |
| O | Regional power demand | [1.56, 3.12] | 0.20 | 0.15 |

插入示例记录并加载 Collection：

```python
data = [
    {"id": "A", "title": "Solar power storage", "embedding": [1.80, 3.60], "popularity": 0.20, "freshness": 0.20},
    {"id": "B", "title": "Renewable energy breakthroughs", "embedding": [1.60, 3.20], "popularity": 0.80, "freshness": 0.90},
    {"id": "C", "title": "Wind energy investment", "embedding": [1.40, 2.80], "popularity": 0.90, "freshness": 0.30},
    {"id": "D", "title": "Battery technology update", "embedding": [1.70, 3.40], "popularity": 0.40, "freshness": 0.70},
    {"id": "E", "title": "Clean energy policy", "embedding": [1.30, 2.60], "popularity": 0.95, "freshness": 0.85},
    {"id": "F", "title": "Solar farms expand", "embedding": [1.50, 3.00], "popularity": 0.30, "freshness": 0.60},
    {"id": "G", "title": "Grid storage research", "embedding": [1.20, 2.40], "popularity": 0.70, "freshness": 0.95},
    {"id": "H", "title": "Energy market outlook", "embedding": [1.90, 3.80], "popularity": 0.10, "freshness": 0.40},
    {"id": "I", "title": "Wind turbine innovation", "embedding": [1.10, 2.20], "popularity": 0.85, "freshness": 0.65},
    {"id": "J", "title": "Hydrogen energy advances", "embedding": [1.44, 2.88], "popularity": 0.60, "freshness": 0.75},
    {"id": "K", "title": "New solar battery", "embedding": [1.76, 3.52], "popularity": 0.90, "freshness": 0.90},
    {"id": "L", "title": "Offshore wind project", "embedding": [1.64, 3.28], "popularity": 0.50, "freshness": 0.40},
    {"id": "M", "title": "Energy storage funding", "embedding": [1.36, 2.72], "popularity": 0.65, "freshness": 0.55},
    {"id": "N", "title": "Coal plant retirement", "embedding": [1.00, 2.00], "popularity": 0.20, "freshness": 0.10},
    {"id": "O", "title": "Regional power demand", "embedding": [1.56, 3.12], "popularity": 0.20, "freshness": 0.15},
]

client.insert(collection_name="articles", data=data)
client.flush(collection_name="articles")
client.load_collection(collection_name="articles")
```

### 配置 Function Chain\{#configure-function-chains}

在 L0 和 L1，每个 Function Chain 使用 map 操作和 num_combine 表达式计算加权得分，并将其写入 &#36;score。L0 结合 ANN 得分和热度；L1 将上述得分与时效性结合。候选结果合并后，L2 Function Chain 根据当前得分排序，最多保留 10 条结果。

合并得分前，请考虑各输入值的范围和分布，包括向量相似度得分。必要时对输入值进行归一化，以确保权重产生预期效果。本示例中的热度和时效性值范围为 0 到 1；IP 得分不一定局限于这一范围。

```python
from pymilvus.function_chain import FunctionChain, FunctionChainStage, col, fn

l0 = (
    FunctionChain(FunctionChainStage.L0_RERANK, name="popularity")
    .map("$score", fn.num_combine(
        col("$score"), col("popularity"),
        mode="weighted", weights=[0.8, 0.2],
    ))
)

l1 = (
    FunctionChain(FunctionChainStage.L1_RERANK, name="freshness")
    .map("$score", fn.num_combine(
        col("$score"), col("freshness"),
        mode="weighted", weights=[0.8, 0.2],
    ))
)

l2 = (
    FunctionChain(FunctionChainStage.L2_RERANK, name="final_order")
    .sort("$score", desc=True, tie_break_col="$id")
    .limit(10)
)
```

### 执行向量搜索\{#run-vector-search}

使用查询向量搜索 embedding 字段，并应用这三个 Function Chain：

```python
query_vector = [0.1, 0.2]
results = client.search(
    collection_name="articles",
    data=[query_vector],
    anns_field="embedding",
    search_params={"metric_type": "IP"},
    limit=100,
    output_fields=["title", "popularity", "freshness"],
    function_chains=[l0, l1, l2],
)
print(results)
```

Zilliz Cloud 按 L0 → L1 → L2 的阶段顺序执行 Function Chain。在普通搜索请求中，每个阶段最多使用一个 Function Chain；需要多个操作时，可将它们放在同一 Function Chain 中。本示例中的 L0 和 L1 会改写得分，L2 则对候选结果排序并限制数量，不会计算新得分。

### 理解搜索结果\{#understand-the-results}

以下过程使用查询向量 [0.1, 0.2]，展示 15 篇文章如何经过各个重排阶段。

以下表格展示文章在 Segment 和 Query Node 中的一种分布。实际 Segment 分布及中间候选结果取决于部署和搜索情况；运行代码不一定得到相同的分布或中间结果。

示例向量用于说明 IP 计算：对每条记录，其向量与 [0.1, 0.2] 的点积即为下表中的 ANN 得分。Query Node 1 搜索 Segment 1 和 2；Query Node 2 搜索 Segment 3 和 4。

#### 1. Segment 中的初始候选结果\{#1-initial-segment-candidates}

<table>
   <tr>
     <th><p>Query Node / Segment</p></th>
     <th><p>Segment 内排名</p></th>
     <th><p>文章 ID</p></th>
     <th><p>ANN 得分（IP）</p></th>
   </tr>
   <tr>
     <td rowspan="4"><p>Query Node 1 / Segment 1</p></td>
     <td><p>1</p></td>
     <td><p>A</p></td>
     <td><p><strong>0.90</strong></p></td>
   </tr>
   <tr>
     <td><p>2</p></td>
     <td><p>D</p></td>
     <td><p><strong>0.85</strong></p></td>
   </tr>
   <tr>
     <td><p>3</p></td>
     <td><p>B</p></td>
     <td><p><strong>0.80</strong></p></td>
   </tr>
   <tr>
     <td><p>4</p></td>
     <td><p>C</p></td>
     <td><p><strong>0.70</strong></p></td>
   </tr>
   <tr>
     <td rowspan="4"><p>Query Node 1 / Segment 2</p></td>
     <td><p>1</p></td>
     <td><p>H</p></td>
     <td><p><strong>0.95</strong></p></td>
   </tr>
   <tr>
     <td><p>2</p></td>
     <td><p>F</p></td>
     <td><p><strong>0.75</strong></p></td>
   </tr>
   <tr>
     <td><p>3</p></td>
     <td><p>E</p></td>
     <td><p><strong>0.65</strong></p></td>
   </tr>
   <tr>
     <td><p>4</p></td>
     <td><p>G</p></td>
     <td><p><strong>0.60</strong></p></td>
   </tr>
   <tr>
     <td rowspan="4"><p>Query Node 2 / Segment 3</p></td>
     <td><p>1</p></td>
     <td><p>K</p></td>
     <td><p><strong>0.88</strong></p></td>
   </tr>
   <tr>
     <td><p>2</p></td>
     <td><p>L</p></td>
     <td><p><strong>0.82</strong></p></td>
   </tr>
   <tr>
     <td><p>3</p></td>
     <td><p>J</p></td>
     <td><p><strong>0.72</strong></p></td>
   </tr>
   <tr>
     <td><p>4</p></td>
     <td><p>I</p></td>
     <td><p><strong>0.55</strong></p></td>
   </tr>
   <tr>
     <td rowspan="3"><p>Query Node 2 / Segment 4</p></td>
     <td><p>1</p></td>
     <td><p>O</p></td>
     <td><p><strong>0.78</strong></p></td>
   </tr>
   <tr>
     <td><p>2</p></td>
     <td><p>M</p></td>
     <td><p><strong>0.68</strong></p></td>
   </tr>
   <tr>
     <td><p>3</p></td>
     <td><p>N</p></td>
     <td><p><strong>0.50</strong></p></td>
   </tr>
</table>

每个 ANN 得分都是查询向量与文章 embedding 的内积。例如，文章 A 的得分为 0.1 × 1.80 + 0.2 × 3.60 = 0.90。文章 H 的初始 ANN 得分最高。

#### 2. L0：结合相似度和热度\{#2-l0-combine-similarity-and-popularity}

L0 在每个 Segment 上分别执行。对于每个候选结果，它将 &#36;score 改写为 0.8 × ANN 得分 + 0.2 × 热度。下表按 Segment 对候选结果分组，并按 L0 得分降序展示以便比较；L0 Function Chain 使用 map，但未显式调用 sort。

<table>
   <tr>
     <th><p>Query Node / Segment</p></th>
     <th><p>文章 ID</p></th>
     <th><p>ANN 得分</p></th>
     <th><p>热度</p></th>
     <th><p>L0 得分</p></th>
   </tr>
   <tr>
     <td rowspan="4"><p>Query Node 1 / Segment 1</p></td>
     <td><p>B</p></td>
     <td><p>0.80</p></td>
     <td><p>0.80</p></td>
     <td><p><strong>0.800</strong></p></td>
   </tr>
   <tr>
     <td><p>A</p></td>
     <td><p>0.90</p></td>
     <td><p>0.20</p></td>
     <td><p><strong>0.760</strong></p></td>
   </tr>
   <tr>
     <td><p>D</p></td>
     <td><p>0.85</p></td>
     <td><p>0.40</p></td>
     <td><p><strong>0.760</strong></p></td>
   </tr>
   <tr>
     <td><p>C</p></td>
     <td><p>0.70</p></td>
     <td><p>0.90</p></td>
     <td><p><strong>0.740</strong></p></td>
   </tr>
   <tr>
     <td rowspan="4"><p>Query Node 1 / Segment 2</p></td>
     <td><p>H</p></td>
     <td><p>0.95</p></td>
     <td><p>0.10</p></td>
     <td><p><strong>0.780</strong></p></td>
   </tr>
   <tr>
     <td><p>E</p></td>
     <td><p>0.65</p></td>
     <td><p>0.95</p></td>
     <td><p><strong>0.710</strong></p></td>
   </tr>
   <tr>
     <td><p>F</p></td>
     <td><p>0.75</p></td>
     <td><p>0.30</p></td>
     <td><p><strong>0.660</strong></p></td>
   </tr>
   <tr>
     <td><p>G</p></td>
     <td><p>0.60</p></td>
     <td><p>0.70</p></td>
     <td><p><strong>0.620</strong></p></td>
   </tr>
   <tr>
     <td rowspan="4"><p>Query Node 2 / Segment 3</p></td>
     <td><p>K</p></td>
     <td><p>0.88</p></td>
     <td><p>0.90</p></td>
     <td><p><strong>0.884</strong></p></td>
   </tr>
   <tr>
     <td><p>L</p></td>
     <td><p>0.82</p></td>
     <td><p>0.50</p></td>
     <td><p><strong>0.756</strong></p></td>
   </tr>
   <tr>
     <td><p>J</p></td>
     <td><p>0.72</p></td>
     <td><p>0.60</p></td>
     <td><p><strong>0.696</strong></p></td>
   </tr>
   <tr>
     <td><p>I</p></td>
     <td><p>0.55</p></td>
     <td><p>0.85</p></td>
     <td><p><strong>0.610</strong></p></td>
   </tr>
   <tr>
     <td rowspan="3"><p>Query Node 2 / Segment 4</p></td>
     <td><p>M</p></td>
     <td><p>0.68</p></td>
     <td><p>0.65</p></td>
     <td><p><strong>0.674</strong></p></td>
   </tr>
   <tr>
     <td><p>O</p></td>
     <td><p>0.78</p></td>
     <td><p>0.20</p></td>
     <td><p><strong>0.664</strong></p></td>
   </tr>
   <tr>
     <td><p>N</p></td>
     <td><p>0.50</p></td>
     <td><p>0.20</p></td>
     <td><p><strong>0.440</strong></p></td>
   </tr>
</table>

例如，在 Segment 1 中，纳入热度后，文章 B 排在 A 和 D 之前：B 的 L0 得分为 0.800，而 A 和 D 均为 0.760。

每个 Query Node 合并其 Segment 的候选结果。在此示例中，15 条候选结果全部进入 L1。

#### 3. L1：纳入时效性\{#3-l1-incorporate-freshness}

L1 处理每个 Query Node 保留的候选结果。它读取当前 &#36;score，并将其改写为 0.8 × L0 得分 + 0.2 × 时效性。下表按 Query Node 对候选结果分组，并在各组中按 L1 得分降序展示以便比较；此 L1 Function Chain 使用 map，但未显式调用 sort。

<table>
   <tr>
     <th><p>Query Node</p></th>
     <th><p>文章 ID</p></th>
     <th><p>L0 得分</p></th>
     <th><p>时效性</p></th>
     <th><p>L1 得分</p></th>
   </tr>
   <tr>
     <td rowspan="8"><p>Query Node 1</p></td>
     <td><p>B</p></td>
     <td><p>0.800</p></td>
     <td><p>0.90</p></td>
     <td><p>0.820</p></td>
   </tr>
   <tr>
     <td><p>D</p></td>
     <td><p>0.760</p></td>
     <td><p>0.70</p></td>
     <td><p>0.748</p></td>
   </tr>
   <tr>
     <td><p>E</p></td>
     <td><p>0.710</p></td>
     <td><p>0.85</p></td>
     <td><p>0.738</p></td>
   </tr>
   <tr>
     <td><p>H</p></td>
     <td><p>0.780</p></td>
     <td><p>0.40</p></td>
     <td><p>0.704</p></td>
   </tr>
   <tr>
     <td><p>G</p></td>
     <td><p>0.620</p></td>
     <td><p>0.95</p></td>
     <td><p>0.686</p></td>
   </tr>
   <tr>
     <td><p>C</p></td>
     <td><p>0.740</p></td>
     <td><p>0.30</p></td>
     <td><p>0.652</p></td>
   </tr>
   <tr>
     <td><p>A</p></td>
     <td><p>0.760</p></td>
     <td><p>0.20</p></td>
     <td><p>0.648</p></td>
   </tr>
   <tr>
     <td><p>F</p></td>
     <td><p>0.660</p></td>
     <td><p>0.60</p></td>
     <td><p>0.648</p></td>
   </tr>
   <tr>
     <td rowspan="7"><p>Query Node 2</p></td>
     <td><p>K</p></td>
     <td><p>0.884</p></td>
     <td><p>0.90</p></td>
     <td><p>0.887</p></td>
   </tr>
   <tr>
     <td><p>J</p></td>
     <td><p>0.696</p></td>
     <td><p>0.75</p></td>
     <td><p>0.707</p></td>
   </tr>
   <tr>
     <td><p>L</p></td>
     <td><p>0.756</p></td>
     <td><p>0.40</p></td>
     <td><p>0.685</p></td>
   </tr>
   <tr>
     <td><p>M</p></td>
     <td><p>0.674</p></td>
     <td><p>0.55</p></td>
     <td><p>0.649</p></td>
   </tr>
   <tr>
     <td><p>I</p></td>
     <td><p>0.610</p></td>
     <td><p>0.65</p></td>
     <td><p>0.618</p></td>
   </tr>
   <tr>
     <td><p>O</p></td>
     <td><p>0.664</p></td>
     <td><p>0.15</p></td>
     <td><p>0.561</p></td>
   </tr>
   <tr>
     <td><p>N</p></td>
     <td><p>0.440</p></td>
     <td><p>0.10</p></td>
     <td><p>0.372</p></td>
   </tr>
</table>

例如，在 Query Node 1 上，纳入时效性后，文章 E 排在 H 之前：E 的得分从 0.710 升至 0.738，而 H 的得分从 0.780 变为 0.704。

Zilliz Cloud 合并各 Query Node 的结果。在此示例中，15 条候选结果全部到达 L2。

#### 4. L2：对全局候选结果排序并限制数量\{#4-l2-sort-and-limit-global-candidates}

L2 根据当前得分对 15 条候选结果降序排序，得分相同时使用主键确定顺序，并保留前 10 条。下表展示完整排名；只有排名第 1–10 的结果会被返回。

##### L2 limit 之前的候选结果排名\{#candidates-ranked-before-the-l2-limit}

以下计算结果展示应用 L2 limit 之前的候选结果排名。标记为“未返回”的 5 条候选结果不会出现在搜索响应中。

| limit 之前的排名 | 文章 ID | 标题 | 得分 | 结果 |
| --- | --- | --- | --- | --- |
| 1 | K | New solar battery | 0.887 | 已返回 |
| 2 | B | Renewable energy breakthroughs | 0.820 | 已返回 |
| 3 | D | Battery technology update | 0.748 | 已返回 |
| 4 | E | Clean energy policy | 0.738 | 已返回 |
| 5 | J | Hydrogen energy advances | 0.707 | 已返回 |
| 6 | H | Energy market outlook | 0.704 | 已返回 |
| 7 | G | Grid storage research | 0.686 | 已返回 |
| 8 | L | Offshore wind project | 0.685 | 已返回 |
| 9 | C | Wind energy investment | 0.652 | 已返回 |
| 10 | M | Energy storage funding | 0.649 | 已返回 |
| 11 | A | Solar power storage | 0.648 | 未返回 |
| 12 | F | Solar farms expand | 0.648 | 未返回 |
| 13 | I | Wind turbine innovation | 0.618 | 未返回 |
| 14 | O | Regional power demand | 0.561 | 未返回 |
| 15 | N | Coal plant retirement | 0.372 | 未返回 |

##### 返回的搜索结果\{#returned-search-results}

执行 limit(10) 后，响应中包含排名前 10 的候选结果。以下数值根据示例数据计算，并四舍五入至小数点后三位。

| 排名 | 文章 ID | 标题 | 得分 |
| --- | --- | --- | --- |
| 1 | K | New solar battery | 0.887 |
| 2 | B | Renewable energy breakthroughs | 0.820 |
| 3 | D | Battery technology update | 0.748 |
| 4 | E | Clean energy policy | 0.738 |
| 5 | J | Hydrogen energy advances | 0.707 |
| 6 | H | Energy market outlook | 0.704 |
| 7 | G | Grid storage research | 0.686 |
| 8 | L | Offshore wind project | 0.685 |
| 9 | C | Wind energy investment | 0.652 |
| 10 | M | Energy storage funding | 0.649 |

纳入热度和时效性后，文章 K 排名第一；而文章 H 的初始 ANN 得分最高。L2 的 limit(10) 保留前 10 条候选结果，其余 5 条不会返回。得分四舍五入至小数点后三位。当实际排序得分相同时，Function Chain 使用主键确定顺序。

&#36;score 是 Function Chain 当前使用的得分，每次 map("&#36;score", ...) 都会替换它。表格中的中间值根据计算推导，用于说明过程；print(results) 打印的是最终搜索响应，不包括这些分阶段表格。

## 使用 limit 控制候选结果数量\{#control-candidate-counts-with-limits}

对于使用 L2 Function Chain 的向量搜索，可通过该 Function Chain 的 limit 操作设置最多保留的结果数。如果到达该操作的候选结果更少，返回的结果也会更少。

搜索请求中的 limit 控制搜索结果窗口，并影响可供重排的候选结果。L2 limit 无法返回未被检索到或在 L2 之前被移除的候选结果。

如果希望根据特定得分保留排名最高的候选结果，请在 limit 之前使用 sort。limit 按当前顺序保留候选结果，本身不会对结果排序。

L1 Function Chain 中的 limit 在全局合并之前分别作用于每个 Query Node。设置过低可能会丢弃原本可以在最终结果中排名靠前的候选结果。请根据应用的召回率和延迟要求选择候选结果数量限制，并验证其在所用搜索类型下的行为。

## 后续步骤\{#next-steps}

如需使用模型进一步处理全局合并后的候选结果，请参阅 [Model Ranker Overview](https://milvus.io/docs/model-ranker-overview.md)。写入 &#36;score 的模型得分会替换当前得分；如果排序逻辑需要同时使用两者，请显式合并这些得分。

## 限制与注意事项\{#limits-and-considerations}

- 候选结果质量：较早阶段的打分和截断会影响哪些候选结果能够进入后续阶段。请同时评估相关性和端到端延迟。

- 兼容性：在普通 Python 搜索中，function_chains 与旧版 ranker 参数互斥。Hybrid Search 的配置位置与结果融合流程不同；请查阅对应版本的参考文档。

- Search Iterator：Function Chain 不能与 Search Iterator 同时使用。

- 排序：Function Chain 不能与 order_by 同时使用。

- 搜索聚合：L1_RERANK 不能与 search_aggregation 同时使用。

- 系统列：&#36;score 是唯一可写的系统列。其他系统列（例如 &#36;id）不可写入。
