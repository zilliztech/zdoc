---
title: "SearchAggregation | C++"
slug: /cpp/cpp/Vector-SearchAggregation
sidebar_label: "SearchAggregation"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`SearchAggregation` は、検索結果を 1 つ以上のフィールドでグループ化し、メトリクス、バケットの並べ替え、トップヒット、および 1 階層のネストされた集計をサポートします。インスタンスは、`SearchRequest::WithSearchAggregation()` または `SearchIteratorRequest::WithSearchAggregation()` を介して渡します。 | C++"
type: origin
token: shared-Vector-SearchAggregation
displayed_sidebar: cppSidebar

---

# SearchAggregation

`SearchAggregation` は、検索結果を 1 つ以上のフィールドでグループ化し、メトリクス、バケットの並べ替え、トップヒット、および 1 階層のネストされた集計をサポートします。インスタンスは、`SearchRequest::WithSearchAggregation()` または `SearchIteratorRequest::WithSearchAggregation()` を介して渡します。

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

    昇順で並べ替えます。

- **DESC**

    降順で並べ替えます。

## AggregationMetricOp\{#aggregationmetricop}

- **AVG**

    フィールド値の平均です。

- **SUM**

    フィールド値の合計です。

- **COUNT**

    エンティティ数です。すべてのフィールドをカウントするには、`field_name = "*"` を使用します。

- **MIN**

    フィールドの最小値です。

- **MAX**

    フィールドの最大値です。

## AggregationTopHits\{#aggregationtophits}

各バケットの上位ドキュメントを返します。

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

- 集計階層は最大 4 階層までサポートします。
- バケットキーフィールドは合計で最大 10 個までサポートします。
- 0 以外のオフセット、ハイブリッド検索、イテレーター、ハイライター、またはグループ化検索とは組み合わせられません。

## 例\{#example}

```cpp
#include <milvus/types/SearchAggregation.h>
using namespace milvus;

auto aggregation = SearchAggregation({"category"}, 10);
aggregation.AddMetric("avg_price", AggregationMetric(AggregationMetricOp::AVG, "price"));
aggregation.AddOrder(AggregationOrder("avg_price", AggregationDirection::DESC));
```
