---
title: "SearchAggregation | C++"
slug: /cpp/cpp/Vector-SearchAggregation
sidebar_label: "SearchAggregation"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`SearchAggregation` 按一个或多个字段对搜索结果进行分组，并支持指标、分桶排序、Top Hits 以及一级嵌套聚合。可通过 `SearchRequest::WithSearchAggregation()` 或 `SearchIteratorRequest::WithSearchAggregation()` 传入实例。 | C++"
type: origin
token: shared-Vector-SearchAggregation
displayed_sidebar: cppSidebar

---

# SearchAggregation

`SearchAggregation` 按一个或多个字段对搜索结果进行分组，并支持指标、分桶排序、Top Hits 以及一级嵌套聚合。可通过 `SearchRequest::WithSearchAggregation()` 或 `SearchIteratorRequest::WithSearchAggregation()` 传入实例。

```cpp
enum class AggregationDirection { ASC, DESC };
enum class AggregationMetricOp { AVG, SUM, COUNT, MIN, MAX };

struct AggregationMetric {
    AggregationMetric(AggregationMetricOp op, std::string field_name);
    AggregationMetricOp op{AggregationMetricOp::COUNT};
    std::string field_name;
};

struct AggregationOrder {
    AggregationOrder(std::string key, AggregationDirection direction, bool null_first = false);
    std::string key;
    AggregationDirection direction{AggregationDirection::ASC};
    bool null_first{false};
};

struct AggregationSort {
    AggregationSort(std::string field_name, AggregationDirection direction, bool null_first = false);
    std::string field_name;
    AggregationDirection direction{AggregationDirection::ASC};
    bool null_first{false};
};
```

## AggregationDirection\{#aggregationdirection}

- **ASC**

    按升序排序。

- **DESC**

    按降序排序。

## AggregationMetricOp\{#aggregationmetricop}

- **AVG**

    字段值的平均值。

- **SUM**

    字段值的总和。

- **COUNT**

    统计 Entity 的数量。使用 `field_name = "*"` 统计所有字段。

- **MIN**

    字段值的最小值。

- **MAX**

    字段值的最大值。

## AggregationTopHits\{#aggregationtophits}

返回每个桶中排名靠前的文档。

```cpp
explicit AggregationTopHits(int64_t size);

int64_t Size() const;
void SetSize(int64_t size);
AggregationTopHits& WithSize(int64_t size);

const std::vector<AggregationSort>& Sorts() const;
void SetSorts(std::vector<AggregationSort>&& sorts);
AggregationTopHits& WithSorts(std::vector<AggregationSort>&& sorts);
AggregationTopHits& AddSort(AggregationSort sort);
Status Validate() const;
```

## SearchAggregation\{#searchaggregation}

```cpp
SearchAggregation(std::vector<std::string> fields, int64_t size);

const std::vector<std::string>& Fields() const;
void SetFields(std::vector<std::string>&& fields);
SearchAggregation& WithFields(std::vector<std::string>&& fields);
SearchAggregation& AddField(std::string field);

int64_t Size() const;
void SetSize(int64_t size);
SearchAggregation& WithSize(int64_t size);

const std::map<std::string, AggregationMetric>& Metrics() const;
void SetMetrics(std::map<std::string, AggregationMetric>&& metrics);
SearchAggregation& WithMetrics(std::map<std::string, AggregationMetric>&& metrics);
SearchAggregation& AddMetric(std::string alias, AggregationMetric metric);

const std::vector<AggregationOrder>& Orders() const;
void SetOrders(std::vector<AggregationOrder>&& orders);
SearchAggregation& WithOrders(std::vector<AggregationOrder>&& orders);
SearchAggregation& AddOrder(AggregationOrder order);

const AggregationTopHitsPtr& TopHits() const;
void SetTopHits(const AggregationTopHitsPtr& top_hits);
SearchAggregation& WithTopHits(const AggregationTopHitsPtr& top_hits);

const SearchAggregationPtr& SubAggregation() const;
void SetSubAggregation(const SearchAggregationPtr& sub_aggregation);
SearchAggregation& WithSubAggregation(const SearchAggregationPtr& sub_aggregation);

Status Validate() const;
```

**注意：**

- 最多支持四级聚合。
- 总共最多支持十个分桶键字段。
- 不能与非零 offset、混合搜索、迭代器、高亮器或分组搜索组合使用。

## 示例\{#example}

```cpp
#include <milvus/types/SearchAggregation.h>
using namespace milvus;

auto aggregation = SearchAggregation({"category"}, 10);
aggregation.AddMetric("avg_price", AggregationMetric(AggregationMetricOp::AVG, "price"));
aggregation.AddOrder(AggregationOrder("avg_price", AggregationDirection::DESC));
```
