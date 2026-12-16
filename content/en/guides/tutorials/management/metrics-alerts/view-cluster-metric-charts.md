---
title: "View Metric Charts | Cloud"
slug: /view-cluster-metric-charts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Use metric charts to track traffic, latency, and resource usage for a vector database or an individual collection. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-view-cluster-metric-charts
sidebar_label: "View Metric Charts"
sidebar_position: 38
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/view-cluster-metric-charts/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# View Metric Charts

Use metric charts to track traffic, latency, and resource usage for a vector database or an individual collection.

## Cluster charts\{#cluster-charts}

This demo shows how to open a cluster from the cluster list and review request performance in Key Metrics.

<Supademo id="cmwu34ytl00lmqmq1do1j6xfd" title=""  />

<Procedures>

1. Open your project in the [Zilliz Cloud console](https://cloud.zilliz.com/login) and select **Serving Clusters**.

1. Find the cluster you want to inspect. To compare clusters first, select **QPS**, **Latency (P99)**, or **Error Rate** above the list. Compare values in the same column (Search, Query, or Hybrid Search) across clusters. Select the cluster name and open **Metrics**.

1. Choose the time range. Use a relative range for recent activity or enter a start and end time to match an incident. To compare metrics at the same timestamp, turn on **Sync Tooltips** and hover over a data point in a chart.

1. Available charts depend on the cluster type. On a Dedicated cluster, start with **Key Metrics** for an overview. Choose a chart group from the table below, or open **All Metrics** to browse all available charts.

    | Chart group | Example metrics and when to use them |
    | --- | --- |
    | Performance | Check read QPS to track request volume, latency to see how long requests take, and failure rate to see how often requests fail. |
    | Resources | Check Query CU Computation for CPU usage and Query CU Capacity to see how close the cluster is to its memory or storage limit. |
    | Data | Check Entity Count for changes in data volume, or Collection Count for changes in the number of collections. |

    For definitions, units, and availability by cluster type, see [resource metrics](./metrics-alerts-reference#resources), [performance metrics](./metrics-alerts-reference#performance), and [data metrics](./metrics-alerts-reference#data).

</Procedures>

## Collection charts\{#collection-charts}

These charts show metrics for one collection in a vector database.

This demo opens a collection from the resource tree and uses QPS (Read) to show how its read request rate changes over time.

<Supademo id="cmwu3bdzt00q6qmq1j8730zt5" title=""  />

<Procedures>

1. Open **Serving Clusters** and locate the cluster that serves your application.

1. Open the metric charts for the collection you want to inspect.

    - If you know its name, open the cluster, expand its database in the resource tree, select the collection name, and open **Metrics**.

    - To compare collections first, open **Collection Overview** using the icon next to the cluster name.

        Select the database, then choose **QPS**, **Latency (P99)**, or **Error Rate**. Compare values in the same column (Search, Query, or Hybrid Search) across collections. Select a collection name to open its charts.

1. Choose a time range to see how the collection’s metrics change over time. Start with **Key Metrics** for an overview. To inspect read QPS, latency, or failure rate, open **Performance**. To track entity counts, open **Data**.

    For collection-level request metrics, see [Performance](./metrics-alerts-reference#performance). For entity counts, see [Data](./metrics-alerts-reference#data).

</Procedures>
