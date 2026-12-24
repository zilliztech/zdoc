---
title: "Analyze Cost | Cloud"
slug: /analyze-cost
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "The Usage page in Zilliz Cloud provides you with a visualized cost analysis tool, enabling you to view and track Zilliz Cloud usage and expenses from multiple dimensions. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-analyze-cost
sidebar_label: "Analyze Cost"
sidebar_position: 60
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/analyze-cost/source.md"

---

import Admonition from '@theme/Admonition';

# Analyze Cost

The **Usage** page in Zilliz Cloud provides you with a visualized cost analysis tool, enabling you to view and track Zilliz Cloud usage and expenses from multiple dimensions.


If you subscribe through a marketplace and want to separate billing by marketplace account, see [Separate Zilliz Cloud Billing on AWS Marketplace](./separate-zilliz-cloud-billing-on-aws-marketplace) and its sibling pages.


## Prerequisites\{#prerequisites}

To access and analyze costs via the Zilliz Cloud usage page, you must have **Organization Owner** or **Billing Admin** permissions.

## Procedures\{#procedures}

There are two ways to analyze costs on Zilliz Cloud.

- Use the [web console](./analyze-cost#via-web-ui) to view usage and cost trends. Unit prices, usage quantities, and usage amounts have a precision of **10 decimal places**. The console omits trailing zeros.

- Use the [RESTful API](./analyze-cost#via-restful-api) to retrieve daily usage details for aggregation and reconciliation. The API and the console use the same precision.

### Via Web UI\{#via-web-ui}

On the **Billing** page, switch to the **Usage** tab. You can monitor the usage and cost trends across various dimensions.

<Admonition type="info" title="Notes">

Usage data is updated on an hourly basis.

</Admonition>

![analyze_cost](https://zdoc-images.s3.us-west-2.amazonaws.com/analyzecost.png "analyze_cost")

- **By Project**

    If you have created multiple projects for different businesses or departments, you can filter and view usage and costs for a specific project.

    For example, if you have created two projects, Default Project (for the R&D department) and Project_01 (for the Marketing department), you can select Default Project in the project filter to analyze the R&D department's usage and costs over the past month.

    The Usage Amount bar chart will visually represent daily usage changes, and the Usage Amount Details table provides data in tabular form.


- **By Cluster**

    If you have created multiple different clusters based on your business, you can filter and view the specific usage and cost of a particular cluster according to the clusters.

    For example, if you have created two different clusters for user information and order information respectively, when you need to check the usage and cost of the cluster storing order information, you can select the corresponding cluster in the filter.


- **By Time Period**

    To review usage and cost trends over a specific time range, you can select a time period in the filter.

    The default time range is 1 month, with a maximum span of 2 months.

    For instance, to analyze daily usage and expenses for August 2024, select August 1, 2024 to August 31, 2024 in the date filter. The Usage Amount bar chart will display daily cost trends for the selected time frame.


- **By Cost Type**

    To examine usage and cost trends for a specific cost type, you can select the desired billing item in the filter.

    Available cost types include CU Costs, Write Costs, Read Costs, Storage Costs (Serverless), Storage Costs (Dedicated), Backup Costs, and Pipelines Costs.

    For example, to analyze total backup costs across all projects over the past month, select Backup Costs in the cost type filter. The Usage Amount bar chart will show the total daily backup costs for the selected time range.


- **By Cloud Region**

    If you have deployed services across multiple cloud regions, you can filter by cloud region to view region-specific usage and costs.

    For instance, if you deployed clusters in both AWS us-east-1 (Virginia) and GCP europe-west3 (Frankfurt), you can filter and view usage and costs for the AWS us-east-1 (Virginia) region.


You can combine multiple filters based on your analysis needs to view visualized usage and cost data. For example, you can filter by project, time period, cost type, and region to gain a comprehensive understanding of your usage trends and costs.



### Via RESTful API\{#via-restful-api}

Use the [Query Daily Usage](/reference/restful/query-daily-usage-v2) API to retrieve daily usage details for your organization. To reconcile an invoice, sum the daily usage amounts for the same billing period and currency. Keep the original precision of each amount. Round the total to two decimal places, then compare it with the corresponding usage amount on the invoice.

The following example retrieves daily usage for January 2024.

```bash
export TOKEN="YOUR_API_KEY"

curl --request POST \
--url "https://api.cloud.zilliz.com/v2/usage/query" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "start": "2024-01-01T00:00:00Z",
    "end": "2024-01-31T00:00:00Z"
}'
```

In the command above,

- `start` specifies the start of the query period in RFC 3339 format (for example, `2024-01-01T00:00:00Z`). Set it to midnight UTC. The API converts timestamps with other offsets to UTC, which can change the date. If the start time is not midnight UTC, the API returns an empty `items` array and a `total` of `0` for that day without reporting an error.

- `end` specifies the end of the query period in RFC 3339 format (for example, `2024-01-31T00:00:00Z`). The end date is inclusive. If you set `end` equal to `start`, the API returns one day of usage.

## FAQ\{#faq}

**How precise are the amounts displayed in the usage details on Zilliz Cloud?**

Zilliz Cloud calculates charges to **10 decimal places**. This precision applies to the unit price, quantity, and amount of each usage item. Invoice totals are shown to two decimal places.

- Call the [Query Daily Usage](/reference/restful/query-daily-usage-v2) API to retrieve daily usage details. Keep the original precision of each amount when calculating the total.

- The **web console** omits trailing zeros. For example, it displays `0.1234000000` as `0.1234`.
